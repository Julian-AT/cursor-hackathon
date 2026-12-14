import { describe, expect, it } from "vitest";
import { activeItem, navFor } from "@/lib/backstage-nav";
import { homeFor, type Role } from "@/lib/roles";

const labels = (roles: Role[]) => navFor(roles).map((group) => `${group.label}: ${group.items.map((item) => item.label).join(", ")}`);

describe("navFor", () => {
  it("gives a judge Insights and the judging pages", () => {
    expect(labels(["judge"])).toEqual(["Overview: Insights", "Judging: Score teams, My stats"]);
  });

  it("gives a mentor Insights and the team directory", () => {
    expect(labels(["mentor"])).toEqual(["Overview: Insights", "Teams: All teams, Participants, Help queue"]);
  });

  it("gives crew Now, Insights and the team directory", () => {
    expect(labels(["crew"])).toEqual(["Overview: Now, Insights", "Teams: All teams, Participants"]);
  });

  it("gives an admin the shared groups, then the admin-only groups", () => {
    expect(labels(["admin"])).toEqual([
      "Overview: Now, Insights",
      "Teams: All teams, Participants, Help queue",
      "Admin · Judging: Judging control, MC sheet, Pitch deck, Reveal",
      "Admin · Staff & event: Staff & Mentors, Access, Activity, Settings",
    ]);
  });


  it("merges roles: an admin who also judges gets the shared Score teams as well", () => {
    expect(labels(["admin", "judge"]).slice(0, 3)).toEqual(["Overview: Now, Insights", "Judging: Score teams, My stats", "Teams: All teams, Participants, Help queue"]);
  });

  it("keeps every admin-only page in an Admin group, and nothing else there", () => {
    const groups = navFor(["admin"]);
    const adminOnly = (item: { roles: readonly Role[] }) => item.roles.every((role) => role === "admin");
    expect(groups.filter((group) => !group.admin).flatMap((group) => group.items).some(adminOnly)).toBe(false);
    expect(groups.filter((group) => group.admin).flatMap((group) => group.items).every(adminOnly)).toBe(true);
    expect(groups.filter((group) => group.admin).every((group) => group.label.startsWith("Admin"))).toBe(true);
  });

  it("always contains each role's home page", () => {
    for (const roles of [["judge"], ["mentor"], ["crew"], ["admin"]] as Role[][]) {
      const hrefs = navFor(roles).flatMap((group) => group.items.map((item) => item.href));
      expect(hrefs).toContain(homeFor(roles));
    }
  });
});

describe("activeItem", () => {
  it("matches the longest prefix, so Access wins over the staff overview", () => {
    expect(activeItem("/backstage/staff/access")?.item.label).toBe("Access");
    expect(activeItem("/backstage/staff")?.item.label).toBe("Staff & Mentors");
  });

  it("lights up the list for a detail page", () => {
    const found = activeItem("/backstage/admin/submissions/123");
    expect(found?.group.label).toBe("Teams");
    expect(found?.item.label).toBe("All teams");
  });

  it("does not treat a shared prefix without a slash as a match", () => {
    expect(activeItem("/backstage/judgingx")?.item.label).toBe("Now");
  });

  it("never marks the stage pages, which open in their own tab", () => {
    expect(activeItem("/backstage/mc")?.item.label).toBe("Now");
  });
});
