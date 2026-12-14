import { describe, expect, it } from "vitest";
import { previewableRoles, previewRole, roles, STAFF_ROLES } from "@/lib/roles";

describe("previewableRoles", () => {
  it("lets an admin preview every other staff role", () => {
    expect(previewableRoles(["admin"])).toEqual(["judge", "mentor", "crew"]);
  });

  it("never offers a role that would widen access: a judge can't preview mentor (full submissions) or crew (team directory)", () => {
    expect(previewableRoles(["judge"])).toEqual([]);
  });

  it("offers nothing to non-admins, even a narrower role they cover", () => {
    expect(previewableRoles(["mentor"])).toEqual([]);
    expect(previewableRoles(["crew"])).toEqual([]);
  });

  it("offers nothing to participants", () => {
    expect(previewableRoles(["user"])).toEqual([]);
  });

  it("only ever narrows: every offered role's permissions are already held", () => {
    for (const own of STAFF_ROLES) {
      for (const target of previewableRoles(["admin", own])) {
        expect(roles.admin.authorize(roles[target].statements).success).toBe(true);
      }
    }
  });
});

describe("previewRole", () => {
  it("accepts a role the account may preview", () => {
    expect(previewRole(["admin"], "judge")).toBe("judge");
  });

  it("ignores a forged or unknown cookie value", () => {
    expect(previewRole(["judge"], "admin")).toBeNull();
    expect(previewRole(["crew"], "mentor")).toBeNull();
    expect(previewRole(["admin"], "owner")).toBeNull();
    expect(previewRole(["admin"], "admin")).toBeNull();
    expect(previewRole(["admin"], undefined)).toBeNull();
  });
});
