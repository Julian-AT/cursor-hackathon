import { describe, expect, it } from "vitest";
import { effectiveRoles, homeFor, isJudgeOnly, isStaff, parseRoles, type Permissions, type Role, roleLabel, rolesAllow, STAFF_ROLES } from "@/lib/roles";

describe("parseRoles", () => {
  it("treats a missing role as a participant", () => {
    expect(parseRoles(null)).toEqual(["user"]);
    expect(parseRoles("")).toEqual(["user"]);
  });

  it("splits comma-separated roles, trims, dedupes and drops unknown names", () => {
    expect(parseRoles("judge, mentor,judge,owner")).toEqual(["judge", "mentor"]);
    expect(parseRoles("crew")).toEqual(["crew"]);
  });

  it("falls back to participant when only unknown names are stored", () => {
    expect(parseRoles("owner")).toEqual(["user"]);
  });

  it("ignores names inherited from Object.prototype", () => {
    expect(parseRoles("constructor,toString,judge")).toEqual(["judge"]);
    expect(parseRoles("__proto__")).toEqual(["user"]);
  });
});

describe("isStaff", () => {
  it("is true for admin, judge, mentor and crew, alone or mixed with the participant default", () => {
    for (const role of STAFF_ROLES) expect(isStaff([role])).toBe(true);
    expect(isStaff(parseRoles("user,judge"))).toBe(true);
  });

  it("is false for participants, missing and unknown roles", () => {
    expect(isStaff(["user"])).toBe(false);
    expect(isStaff(parseRoles(null))).toBe(false);
    expect(isStaff(parseRoles("owner,superuser"))).toBe(false);
    expect(isStaff([])).toBe(false);
  });
});

describe("effectiveRoles", () => {
  it("adds admin for accounts in ADMIN_USER_IDS, whatever is stored", () => {
    expect(effectiveRoles(null, "u1", ["u1"])).toEqual(["admin"]);
    expect(effectiveRoles("user", "u1", ["u1"])).toEqual(["admin"]);
    expect(effectiveRoles("judge", "u1", ["u0", "u1"])).toEqual(["judge", "admin"]);
    expect(effectiveRoles("admin", "u1", ["u1"])).toEqual(["admin"]);
  });

  it("keeps stored roles for everyone else", () => {
    expect(effectiveRoles("user", "u2", ["u1"])).toEqual(["user"]);
    expect(effectiveRoles("crew,mentor", "u2", [])).toEqual(["crew", "mentor"]);
  });

  it("makes an env admin staff even with an unknown stored role", () => {
    expect(isStaff(effectiveRoles("owner", "u1", ["u1"]))).toBe(true);
    expect(isStaff(effectiveRoles("owner", "u2", ["u1"]))).toBe(false);
  });
});

describe("homeFor", () => {
  it("lands judges on their scoring queue unless they also run the event", () => {
    expect(homeFor(["judge"])).toBe("/backstage/judging");
    expect(homeFor(["judge", "mentor"])).toBe("/backstage/judging");
    expect(homeFor(["judge", "admin"])).toBe("/backstage");
    expect(homeFor(["judge", "crew"])).toBe("/backstage");
  });

  it("lands admins and crew on Now, mentors on Teams", () => {
    expect(homeFor(["admin"])).toBe("/backstage");
    expect(homeFor(["crew"])).toBe("/backstage");
    expect(homeFor(["mentor", "crew"])).toBe("/backstage");
    expect(homeFor(["mentor"])).toBe("/backstage/admin/submissions");
  });
});

describe("isJudgeOnly", () => {
  it("is true only for judges without another staff role", () => {
    expect(isJudgeOnly(["judge"])).toBe(true);
    expect(isJudgeOnly(["user", "judge"])).toBe(true);
    expect(isJudgeOnly(["judge", "mentor"])).toBe(false);
    expect(isJudgeOnly(["admin"])).toBe(false);
  });
});

/** Every permission set a backstage page, action or route asks for, and the roles that hold it. */
const MATRIX: [string, Permissions, Role[]][] = [
  ["score", { evaluation: ["score"] }, ["judge", "admin"]],
  ["manage judging", { evaluation: ["manage"] }, ["admin"]],
  ["publish", { results: ["publish"] }, ["admin"]],
  ["reset final", { evaluation: ["manage"], results: ["publish"] }, ["admin"]],
  ["correct", { submission: ["correct"] }, ["admin"]],
  ["unlock", { submission: ["unlock"] }, ["admin"]],
  ["team directory", { team: ["read"] }, ["judge", "mentor", "crew", "admin"]],
  ["unlock state", { team: ["unlocks"] }, ["judge", "admin"]],
  ["read answers", { submission: ["read"] }, ["judge", "mentor", "admin"]],
  ["participant emails", { participant: ["email"] }, ["judge", "admin"]],
  ["read notes", { note: ["read"] }, ["mentor", "admin"]],
  ["write notes", { note: ["write"] }, ["mentor", "admin"]],
  ["handle help", { help: ["handle"] }, ["mentor", "admin"]],
  ["read notice", { notice: ["read"] }, ["judge", "mentor", "crew", "admin"]],
  ["write notice", { notice: ["write"] }, ["admin"]],
  ["invite", { user: ["create", "set-role"] }, ["admin"]],
  ["people", { user: ["list", "set-role"] }, ["admin"]],
];

describe("rolesAllow", () => {
  it.each(MATRIX)("%s: only the listed roles hold it", (_, permissions, allowed) => {
    for (const role of ["user", ...STAFF_ROLES] as Role[]) {
      expect(rolesAllow([role], permissions), `${role}`).toBe(allowed.includes(role));
    }
  });

  it("gives participants nothing in backstage, not even help requests", () => {
    expect(rolesAllow(["user"], { help: ["request"] })).toBe(false);
  });

  it("gives admins only the user actions the dashboard needs", () => {
    expect(rolesAllow(["admin"], { user: ["create", "list", "set-role"] })).toBe(true);
    expect(rolesAllow(["admin"], { user: ["delete"] })).toBe(false);
    expect(rolesAllow(["admin"], { user: ["impersonate"] })).toBe(false);
    expect(rolesAllow(["admin"], { user: ["set-password"] })).toBe(false);
  });

  it("grants when any one of several roles allows it", () => {
    expect(rolesAllow(["judge", "mentor"], { note: ["read"] })).toBe(true);
  });

  it("lets judges read teams, team pages and participants like admins, but not act, read notes or see other judges' scores", () => {
    expect(rolesAllow(["judge"], { team: ["read", "unlocks"], submission: ["read"], participant: ["email"] })).toBe(true);
    const refused: Permissions[] = [
      { evaluation: ["manage"] },
      { results: ["publish"] },
      { submission: ["correct"] },
      { submission: ["unlock"] },
      { note: ["read"] },
      { note: ["write"] },
      { help: ["handle"] },
      { notice: ["write"] },
      { user: ["list"] },
      { user: ["create"] },
      { user: ["set-role"] },
    ];
    for (const permissions of refused) expect(rolesAllow(["judge"], permissions), JSON.stringify(permissions)).toBe(false);
  });

  it("requires every requested action", () => {
    expect(rolesAllow(["mentor"], { submission: ["read", "correct"] })).toBe(false);
    expect(rolesAllow(["admin"], { submission: ["read", "correct", "unlock"], results: ["publish"] })).toBe(true);
  });
});

describe("roleLabel", () => {
  it("shows staff roles without the participant default", () => {
    expect(roleLabel(["user", "admin"])).toBe("Admin");
    expect(roleLabel(["judge", "mentor"])).toBe("Judge · Mentor");
    expect(roleLabel(["crew"])).toBe("Crew");
    expect(roleLabel(["user"])).toBe("Participant");
  });
});
