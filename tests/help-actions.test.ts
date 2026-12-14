import { type SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ current: null as null | { user: Record<string, unknown> } }));
/** Each awaited query takes the next queued result; every builder call is logged with its arguments. */
const fake = vi.hoisted(() => ({ results: [] as unknown[], calls: [] as { key: string; args: unknown[] }[] }));

vi.mock("@/lib/session", () => ({ getSession: async () => session.current, getGithubToken: async () => null }));
vi.mock("@/lib/auth", () => ({ ADMIN_USER_IDS: [], auth: { api: {} } }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));
vi.mock("@/db", () => {
  const chain: object = new Proxy(() => chain, {
    get: (_, key) => {
      if (key === "then") {
        return (resolve: (value: unknown) => void, reject: (error: Error) => void) =>
          fake.results.length ? resolve(fake.results.shift()) : reject(new Error("unexpected query"));
      }
      fake.calls.push({ key: String(key), args: [] });
      return chain;
    },
    apply: (_, __, args) => {
      const last = fake.calls.at(-1);
      if (last) last.args = args;
      return chain;
    },
  });
  return { db: chain };
});

const { cancelHelp, getHelpState, requestHelp } = await import("@/app/submit/help-actions");
const { claimHelp, releaseHelp, addTeamNote } = await import("@/app/backstage/(app)/help/actions");

const dialect = new PgDialect();
const called = (key: string) => fake.calls.filter((call) => call.key === key);
const query = (key: string) => dialect.sqlToQuery(called(key)[0].args[0] as SQL);

const ID = "11111111-1111-4111-8111-111111111111";
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

function signInAs(role = "user", banned = false) {
  session.current = { user: { id: "user-1", name: "Team Lead", email: "lead@test", image: null, role, banned } };
}

beforeEach(() => {
  session.current = null;
  fake.results = [];
  fake.calls = [];
});

describe("getHelpState", () => {
  it("tells signed-out visitors apart from signed-in users without a submission", async () => {
    await expect(getHelpState()).resolves.toEqual({ eligible: false, signedIn: false });
    expect(fake.calls).toHaveLength(0);
    signInAs();
    fake.results.push([]);
    await expect(getHelpState()).resolves.toEqual({ eligible: false, signedIn: true });
  });

  it("treats a banned user as signed out", async () => {
    signInAs("user", true);
    await expect(getHelpState()).resolves.toEqual({ eligible: false, signedIn: false });
  });

  it("returns the open or claimed request, and nothing once it is done", async () => {
    signInAs();
    const createdAt = minutesAgo(4);
    fake.results.push([{ id: "sub-1" }], [{ status: "claimed", message: "stuck", location: null, createdAt, mentorName: "Ana Silva" }]);
    await expect(getHelpState()).resolves.toEqual({
      eligible: true,
      request: { status: "claimed", message: "stuck", location: null, createdAt: createdAt.toISOString(), mentorName: "Ana Silva" },
    });
    fake.results.push([{ id: "sub-1" }], [{ status: "done", message: "stuck", location: null, createdAt, mentorName: "Ana" }]);
    await expect(getHelpState()).resolves.toEqual({ eligible: true, request: null });
  });
});

describe("requestHelp", () => {
  it("refuses without a session or a submission, before touching help requests", async () => {
    await expect(requestHelp("stuck", "")).resolves.toMatchObject({ ok: false });
    signInAs();
    fake.results.push([]);
    await expect(requestHelp("stuck", "")).resolves.toMatchObject({ ok: false });
    expect(called("execute")).toHaveLength(0);
  });

  it("validates before looking at the queue", async () => {
    signInAs();
    fake.results.push([{ id: "sub-1" }]);
    await expect(requestHelp("   ", "table 3")).resolves.toEqual({ ok: false, error: "Say what you're stuck on." });
    expect(fake.results).toHaveLength(0);
    expect(called("execute")).toHaveLength(0);
  });

  it("refuses a second request while one is open, and a new one within two minutes", async () => {
    signInAs();
    fake.results.push([{ id: "sub-1" }], [{ status: "open", createdAt: minutesAgo(30) }]);
    await expect(requestHelp("stuck", "")).resolves.toMatchObject({ ok: false, error: expect.stringMatching(/already/) });
    fake.results.push([{ id: "sub-1" }], [{ status: "cancelled", createdAt: minutesAgo(1) }]);
    await expect(requestHelp("stuck", "")).resolves.toMatchObject({ ok: false, error: expect.stringMatching(/Try again in \d+ s/) });
    expect(called("execute")).toHaveLength(0);
  });

  it("inserts for the caller's own submission with the trimmed text, guarded in the same statement", async () => {
    signInAs();
    const createdAt = new Date();
    fake.results.push([{ id: "sub-1" }], [], { rows: [{ id: "req-1" }] }, [{ status: "open", message: "agent loops", location: "table 3", createdAt, mentorName: null }]);
    const result = await requestHelp("  agent\n loops ", " table 3 ");
    expect(result).toEqual({
      ok: true,
      state: { eligible: true, request: { status: "open", message: "agent loops", location: "table 3", createdAt: createdAt.toISOString(), mentorName: null } },
    });
    const insert = query("execute");
    expect(insert.sql).toMatch(/insert into "help_request"/);
    expect(insert.sql).toMatch(/where not exists/);
    expect(insert.params).toEqual(["sub-1", "user-1", "agent loops", "table 3", "sub-1", 120]);
  });

  it("reports a request that lost the race to a second tab", async () => {
    signInAs();
    fake.results.push([{ id: "sub-1" }], [], { rows: [] });
    await expect(requestHelp("stuck", null)).resolves.toMatchObject({ ok: false });
  });
});

describe("cancelHelp", () => {
  it("cancels only the caller's own open or claimed request", async () => {
    signInAs();
    fake.results.push([{ id: "sub-1" }], []);
    await expect(cancelHelp()).resolves.toEqual({ ok: true, state: { eligible: true, request: null } });
    expect(called("set")[0].args[0]).toMatchObject({ status: "cancelled" });
    const where = dialect.sqlToQuery(called("where").at(-1)?.args[0] as SQL);
    expect(where.params).toEqual(["sub-1", "open", "claimed"]);
  });

  it("refuses signed-out callers without touching the database", async () => {
    await expect(cancelHelp()).resolves.toMatchObject({ ok: false });
    expect(fake.calls).toHaveLength(0);
  });
});

describe("mentor actions", () => {
  it("refuses participants and crew", async () => {
    for (const role of ["user", "crew", "judge"]) {
      signInAs(role);
      await expect(claimHelp(ID)).rejects.toThrow("Not allowed");
      await expect(addTeamNote(ID, "note")).rejects.toThrow("Not allowed");
    }
  });

  it("claims only an open request", async () => {
    signInAs("mentor");
    fake.results.push([]);
    await expect(claimHelp(ID)).resolves.toMatchObject({ ok: false });
    expect(called("set")[0].args[0]).toMatchObject({ status: "claimed", mentorId: "user-1" });
    const where = dialect.sqlToQuery(called("where")[0].args[0] as SQL);
    expect(where.params).toEqual([ID, "open"]);
  });

  it("lets a mentor release only their own claim, and an admin anyone's", async () => {
    signInAs("mentor");
    fake.results.push([{ id: ID }]);
    await expect(releaseHelp(ID)).resolves.toEqual({ ok: true });
    expect(dialect.sqlToQuery(called("where")[0].args[0] as SQL).params).toEqual([ID, "claimed", "user-1"]);

    fake.calls = [];
    signInAs("admin");
    fake.results.push([{ id: ID }]);
    await expect(releaseHelp(ID)).resolves.toEqual({ ok: true });
    expect(dialect.sqlToQuery(called("where")[0].args[0] as SQL).params).toEqual([ID, "claimed"]);
  });

  it("rejects a malformed id and an empty note without a query", async () => {
    signInAs("mentor");
    await expect(claimHelp("nope")).resolves.toMatchObject({ ok: false });
    await expect(addTeamNote(ID, "  ")).resolves.toMatchObject({ ok: false });
    expect(fake.calls).toHaveLength(0);
  });
});
