import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ current: null as null | { user: Record<string, unknown> } }));
const viewAs = vi.hoisted(() => ({ current: undefined as string | undefined }));

vi.mock("@/lib/session", () => ({ getSession: async () => session.current, getGithubToken: async () => null }));
vi.mock("@/lib/auth", () => ({ ADMIN_USER_IDS: ["env-admin"], auth: { api: {} } }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (viewAs.current ? { value: viewAs.current } : undefined), set: () => undefined, delete: () => undefined }),
  headers: async () => new Headers(),
}));
/** Any query chain is accepted and only rejects when awaited, so a call that got past the gate fails with "db touched". */
vi.mock("@/db", () => {
  const chain: object = new Proxy(() => chain, {
    get: (_, key) => (key === "then" ? (_: unknown, reject: (error: Error) => void) => reject(new Error("db touched")) : chain),
    apply: () => chain,
  });
  return { db: chain };
});

function signInAs(role: string) {
  session.current = { user: { id: `user-${role}`, name: role, email: `${role}@test`, image: null, role, banned: false } };
}

type Action = (...args: unknown[]) => Promise<unknown>;
const actionModules = import.meta.glob<Record<string, Action>>("../src/app/backstage/**/actions.ts");
const routeModules = import.meta.glob<Record<string, Action>>("../src/app/backstage/**/route.ts");

/** Which of the four non-admin roles may call each module's actions; everything else must be refused. */
const ALLOWED: Record<string, string[]> = {
  "../src/app/backstage/(app)/judging/actions.ts": ["judge"],
  "../src/app/backstage/(app)/help/actions.ts": ["mentor"],
  "../src/app/backstage/(app)/search/actions.ts": ["judge", "mentor", "crew"],
};

const ROLES = ["user", "crew", "mentor", "judge"];
const DUMMY = ["00000000-0000-0000-0000-000000000000", 15, {}, null, "a reason"];

beforeEach(() => {
  session.current = null;
  viewAs.current = undefined;
});

describe("previewing another role", () => {
  it("narrows an admin previewing as judge: admin actions refuse, scoring passes the gate", async () => {
    const admin = await actionModules["../src/app/backstage/(app)/admin/judging/actions.ts"]();
    const judging = await actionModules["../src/app/backstage/(app)/judging/actions.ts"]();
    signInAs("admin");
    viewAs.current = "judge";
    await expect(admin.setJudgingOpen(true)).rejects.toThrow("Not allowed");
    await expect(judging.saveScores("00000000-0000-0000-0000-000000000000", {}, "")).rejects.toThrow("db touched");
  });

  it("ignores a forged preview cookie on a judge", async () => {
    const admin = await actionModules["../src/app/backstage/(app)/admin/judging/actions.ts"]();
    signInAs("judge");
    viewAs.current = "admin";
    await expect(admin.setJudgingOpen(true)).rejects.toThrow("Not allowed");
  });

  it("lets an admin switch back while previewing, and refuses a role it may not preview", async () => {
    const { setViewAs } = await actionModules["../src/app/backstage/(app)/actions.ts"]();
    signInAs("admin");
    viewAs.current = "judge";
    await expect(setViewAs(null)).resolves.toEqual({ ok: true });
    await expect(setViewAs("admin")).resolves.toMatchObject({ ok: false });
  });
});

describe("backstage server actions", () => {
  it("found the action modules", () => {
    expect(Object.keys(actionModules).length).toBeGreaterThanOrEqual(4);
  });

  for (const [path, load] of Object.entries(actionModules)) {
    for (const role of ROLES) {
      if (ALLOWED[path]?.includes(role)) continue;
      it(`${path.replace("../src/app/backstage/", "")} refuses ${role === "user" ? "a participant" : role}`, async () => {
        const actions = await load();
        const names = Object.keys(actions).filter((name) => typeof actions[name] === "function");
        expect(names.length).toBeGreaterThan(0);
        for (const name of names) {
          signInAs(role);
          await expect(actions[name](...DUMMY), name).rejects.toThrow("Not allowed");
        }
      });
    }
  }

  it("lets a judge past the gate of the scoring actions (the mocked db then stops them)", async () => {
    const actions = await actionModules["../src/app/backstage/(app)/judging/actions.ts"]();
    signInAs("judge");
    await expect(actions.saveScores("00000000-0000-0000-0000-000000000000", {}, "")).rejects.toThrow("db touched");
  });

  it("refuses signed-out callers and banned admins", async () => {
    const actions = await actionModules["../src/app/backstage/(app)/admin/judging/actions.ts"]();
    await expect(actions.setJudgingOpen(true)).rejects.toThrow("Not allowed");
    session.current = { user: { id: "a", name: "a", email: "a@test", image: null, role: "admin", banned: true } };
    await expect(actions.setJudgingOpen(true)).rejects.toThrow("Not allowed");
  });
});

describe("backstage route handlers", () => {
  it("found the export route", () => {
    expect(Object.keys(routeModules)).toContain("../src/app/backstage/(app)/admin/judging/export/route.ts");
  });

  it("lets an admin and an env admin past the gate (the mocked db then stops them)", async () => {
    const { GET } = await routeModules["../src/app/backstage/(app)/admin/judging/export/route.ts"]();
    signInAs("admin");
    await expect(GET(new Request("http://localhost/x"))).rejects.toThrow("db touched");
    session.current = { user: { id: "env-admin", name: "e", email: "e@test", image: null, role: "user", banned: false } };
    await expect(GET(new Request("http://localhost/x"))).rejects.toThrow("db touched");
  });

  it("refuses a banned admin and an unknown stored role", async () => {
    const { GET } = await routeModules["../src/app/backstage/(app)/admin/judging/export/route.ts"]();
    session.current = { user: { id: "b", name: "b", email: "b@test", image: null, role: "admin", banned: true } };
    expect(((await GET(new Request("http://localhost/x"))) as Response).status).toBe(403);
    signInAs("owner");
    expect(((await GET(new Request("http://localhost/x"))) as Response).status).toBe(403);
  });

  for (const [path, load] of Object.entries(routeModules)) {
    for (const role of [...ROLES, null]) {
      it(`${path.replace("../src/app/backstage/", "")} answers 403 to ${role ?? "signed out"}`, async () => {
        const { GET } = await load();
        if (role) signInAs(role);
        const response = (await GET(new Request("http://localhost/x"))) as Response;
        expect(response.status).toBe(403);
      });
    }
  }
});
