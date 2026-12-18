import { describe, expect, it } from "vitest";
import { activeItem, NAV, navAllows, navFor } from "@/lib/backstage-nav";
import { homeFor, type Permissions, type Role, rolesAllow, STAFF_ROLES } from "@/lib/roles";

const labels = (roles: Role[]) => navFor(roles).map((group) => `${group.label}: ${group.items.map((item) => item.label).join(", ")}`);

describe("navFor", () => {
  it("gives a judge Now, Insights, the judging pages and the team directory, without the help queue or admin pages", () => {
    expect(labels(["judge"])).toEqual(["Overview: Now, Insights", "Judging: Score teams, My stats", "Teams: All teams, Participants"]);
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
      "Admin · Judging: Judging control, Kickoff deck, MC sheet, Pitch deck, Reveal",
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

/** Pages whose server check is a permission: the nav must offer them to exactly the roles that hold it. */
const PAGE_PERMISSIONS: [string, Permissions][] = [
  ["/backstage/admin/submissions", { team: ["read"] }],
  ["/backstage/participants", { team: ["read"] }],
  ["/backstage/help", { help: ["handle"] }],
  ["/backstage/admin/judging", { evaluation: ["manage"] }],
  ["/backstage/admin/activity", { evaluation: ["manage"] }],
  ["/backstage/admin/settings", { evaluation: ["manage"] }],
  ["/backstage/mc", { results: ["publish"] }],
  ["/backstage/pitch", { results: ["publish"] }],
  ["/backstage/kickoff", { results: ["publish"] }],
  ["/backstage/reveal", { results: ["publish"] }],
  ["/backstage/staff", { user: ["list", "set-role"] }],
  ["/backstage/staff/access", { user: ["list", "set-role"] }],
];

describe("navAllows", () => {
  it("opens Now to admins, crew and judges, not to mentors", () => {
    expect(navAllows(["admin"], "/backstage")).toBe(true);
    expect(navAllows(["crew"], "/backstage")).toBe(true);
    expect(navAllows(["judge"], "/backstage")).toBe(true);
    expect(navAllows(["mentor"], "/backstage")).toBe(false);
  });

  it.each(PAGE_PERMISSIONS)("%s: the nav and the page's permission agree for every staff role", (href, permissions) => {
    for (const role of STAFF_ROLES) expect(navAllows([role], href), role).toBe(rolesAllow([role], permissions));
  });

  it("covers every nav page except those listed by role: Now, Insights and the judges-only scoring pages", () => {
    const covered = new Set(PAGE_PERMISSIONS.map(([href]) => href));
    const rest = NAV.flatMap((group) => group.items.map((item) => item.href)).filter((href) => !covered.has(href));
    expect(rest).toEqual(["/backstage", "/backstage/insights", "/backstage/judging", "/backstage/judging/stats"]);
  });

  it("keeps judges out of judging control, the stage pages and every other admin page", () => {
    const adminOnly = NAV.filter((group) => group.admin).flatMap((group) => group.items.map((item) => item.href));
    expect(adminOnly.length).toBeGreaterThan(0);
    for (const href of [...adminOnly, "/backstage/help"]) expect(navAllows(["judge"], href), href).toBe(false);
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

  it("gives a judge on a team page the All teams breadcrumb, as their nav holds it", () => {
    expect(activeItem("/backstage/admin/submissions/123", navFor(["judge"]))?.item.label).toBe("All teams");
  });

  it("does not treat a shared prefix without a slash as a match", () => {
    expect(activeItem("/backstage/judgingx")?.item.label).toBe("Now");
  });

  it("never marks the stage pages, which open in their own tab", () => {
    expect(activeItem("/backstage/mc")?.item.label).toBe("Now");
  });
});
