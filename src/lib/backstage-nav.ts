import type { Role } from "@/lib/roles";

export type NavIcon = "now" | "insights" | "score" | "stats" | "control" | "kickoff" | "mc" | "pitch" | "reveal" | "teams" | "participants" | "help" | "staff" | "access" | "activity" | "settings";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
  roles: readonly Role[];
  /** Opens outside the sidebar shell (the stage pages), so it never lights up as the current page. */
  external?: boolean;
}

export interface NavGroup {
  label: string;
  /** Only admins see it: the sidebar puts it under the Admin heading. */
  admin?: boolean;
  items: readonly NavItem[];
}

const ADMIN: readonly Role[] = ["admin"];
const STAFF: readonly Role[] = ["admin", "judge", "mentor", "crew"];

/** Backstage navigation: one source for the sidebar and the page breadcrumbs. Shared groups first, then admin-only ones. */
export const NAV: readonly NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/backstage", label: "Now", icon: "now", roles: ["admin", "crew", "judge"] },
      { href: "/backstage/insights", label: "Insights", icon: "insights", roles: STAFF },
    ],
  },
  {
    label: "Judging",
    items: [
      { href: "/backstage/judging", label: "Score teams", icon: "score", roles: ["judge"] },
      { href: "/backstage/judging/stats", label: "My stats", icon: "stats", roles: ["judge"] },
    ],
  },
  {
    label: "Teams",
    items: [
      { href: "/backstage/admin/submissions", label: "All teams", icon: "teams", roles: STAFF },
      { href: "/backstage/participants", label: "Participants", icon: "participants", roles: STAFF },
      { href: "/backstage/help", label: "Help queue", icon: "help", roles: ["admin", "mentor"] },
    ],
  },
  {
    label: "Admin · Judging",
    admin: true,
    items: [
      { href: "/backstage/admin/judging", label: "Judging control", icon: "control", roles: ADMIN },
      { href: "/backstage/kickoff", label: "Kickoff deck", icon: "kickoff", roles: ADMIN, external: true },
      { href: "/backstage/mc", label: "MC sheet", icon: "mc", roles: ADMIN, external: true },
      { href: "/backstage/pitch", label: "Pitch deck", icon: "pitch", roles: ADMIN, external: true },
      { href: "/backstage/reveal", label: "Reveal", icon: "reveal", roles: ADMIN, external: true },
    ],
  },
  {
    label: "Admin · Staff & event",
    admin: true,
    items: [
      { href: "/backstage/staff", label: "Staff & Mentors", icon: "staff", roles: ADMIN },
      { href: "/backstage/staff/access", label: "Access", icon: "access", roles: ADMIN },
      { href: "/backstage/admin/activity", label: "Activity", icon: "activity", roles: ADMIN },
      { href: "/backstage/admin/settings", label: "Settings", icon: "settings", roles: ADMIN },
    ],
  },
];

/** The groups and items a staff member with these roles sees; groups without items are left out. */
export function navFor(roles: readonly Role[]): NavGroup[] {
  return NAV.map((group) => ({ ...group, items: group.items.filter((item) => item.roles.some((role) => roles.includes(role))) })).filter(
    (group) => group.items.length > 0,
  );
}

/** Whether the nav offers this page to these roles; for pages gated by role rather than by a permission, such as Now. */
export function navAllows(roles: readonly Role[], href: string): boolean {
  return navFor(roles).some((group) => group.items.some((item) => item.href === href));
}

/** The entry for a path: the longest href that prefixes it, so detail pages light up their list. */
export function activeItem(pathname: string, groups: readonly NavGroup[] = NAV): { group: NavGroup; item: NavItem } | null {
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      if (item.external) continue;
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.item.href.length)) best = { group, item };
    }
  }
  return best;
}
