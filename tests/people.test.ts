import { describe, expect, it } from "vitest";
import { parseAccess, parseStaffInput, storedRoles } from "@/lib/admin/people";
import { inviteEmail, magicLinkEmail } from "@/lib/email";

describe("parseStaffInput", () => {
  const valid = { email: "  Judge@Example.COM ", name: " Ada  Lovelace ", roles: ["judge", "mentor"], tracks: ["Crypto challenge"] };

  it("lowercases the email, tidies the name and keeps known staff roles and tracks", () => {
    expect(parseStaffInput(valid)).toEqual({
      ok: true,
      value: { email: "judge@example.com", name: "Ada Lovelace", roles: ["judge", "mentor"], tracks: ["Crypto challenge"], githubLogin: null },
    });
  });

  it("keeps an optional GitHub login without the @", () => {
    expect(parseStaffInput({ ...valid, githubLogin: " @Ada-L " })).toMatchObject({ ok: true, value: { githubLogin: "Ada-L" } });
    expect(parseStaffInput({ ...valid, githubLogin: "not a login" })).toEqual({ ok: false, error: "That isn't a GitHub username." });
  });

  it("accepts crew as a staff role", () => {
    expect(parseStaffInput({ ...valid, roles: ["crew"] })).toMatchObject({ ok: true, value: { roles: ["crew"] } });
  });

  it("dedupes roles and tracks", () => {
    const parsed = parseStaffInput({ ...valid, roles: ["judge", "judge"], tracks: ["Crypto challenge", "Crypto challenge"] });
    expect(parsed).toMatchObject({ ok: true, value: { roles: ["judge"], tracks: ["Crypto challenge"] } });
  });

  it("rejects a bad email, an empty name, no staff role, or unknown roles and tracks", () => {
    expect(parseStaffInput({ ...valid, email: "nope" })).toEqual({ ok: false, error: "Enter a valid email." });
    expect(parseStaffInput({ ...valid, name: "  " })).toEqual({ ok: false, error: "Enter a name." });
    expect(parseStaffInput({ ...valid, roles: [] })).toEqual({ ok: false, error: "Pick at least one role." });
    expect(parseStaffInput({ ...valid, roles: ["user"] })).toEqual({ ok: false, error: "Pick at least one role." });
    expect(parseStaffInput({ ...valid, roles: ["owner"] })).toEqual({ ok: false, error: "Unknown role." });
    expect(parseStaffInput({ ...valid, tracks: ["Cooking"] })).toEqual({ ok: false, error: "Unknown track." });
    expect(parseStaffInput(null)).toEqual({ ok: false, error: "Enter a valid email." });
  });
});

describe("parseAccess", () => {
  it("rejects roles or tracks that aren't lists, instead of treating them as none", () => {
    expect(parseAccess("judge", [], null)).toEqual({ ok: false, error: "Unknown role." });
    expect(parseAccess(["judge"], "Crypto challenge", null)).toEqual({ ok: false, error: "Unknown track." });
    expect(parseAccess(["judge", 3], [], null)).toEqual({ ok: false, error: "Unknown role." });
  });

  it("accepts deliberately empty lists", () => {
    expect(parseAccess([], [], "")).toEqual({ ok: true, value: { roles: [], tracks: [], githubLogin: null } });
  });
});

describe("storedRoles", () => {
  it("stores staff roles, or participant when none is left", () => {
    expect(storedRoles(["mentor", "judge"])).toEqual(["judge", "mentor"]);
    expect(storedRoles(["crew", "admin"])).toEqual(["crew", "admin"]);
    expect(storedRoles([])).toEqual(["user"]);
  });
});

describe("inviteEmail", () => {
  it("tells staff their role, the day and to sign in on the device they'll use", () => {
    const email = inviteEmail("Ada", ["judge", "mentor"], "https://x.test/link");
    expect(email.subject).toContain("Backstage");
    expect(email.text).toContain("Judge and Mentor");
    expect(email.text).toContain("Friday, December 18");
    expect(email.text).toContain("device you'll use on the day");
    expect(email.text).toContain("https://x.test/link");
  });
});

describe("email html", () => {
  it("escapes the invitee's name and links the button and the fallback to the url", () => {
    const email = inviteEmail('<img src=x onerror="alert(1)">', ["crew"], "https://x.test/link?a=1&b=2");
    expect(email.html).not.toContain("<img src=x");
    expect(email.html).toContain("&#60;img src=x");
    expect(email.html.match(/href="https:\/\/x\.test\/link\?a=1&#38;b=2"/g)).toHaveLength(2);
    expect(email.html).toContain("/email/grok-build-tile.png");
    expect(email.html).toContain("prefers-color-scheme:dark");
  });

  it("gives the sign-in email the same shell", () => {
    const email = magicLinkEmail("https://x.test/in");
    expect(email.html).toContain("Sign in to <strong");
    expect(email.text).toContain("https://x.test/in");
  });
});
