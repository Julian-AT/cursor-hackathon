"use server";

import { db } from "@/db";
import { submission } from "@/db/schema";
import { type PaletteEntry, type SearchIndex, staffEntries, teamEntries } from "@/components/dashboard/command/search";
import { can, staffViewer, type Viewer } from "@/lib/access";
import { listPeople, SUBMISSION_NAME, SUBMISSION_TRACK, TEAM_ORDER } from "@/lib/admin/queries";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { staffRolesOf } from "@/lib/insights/staff";

async function teamsFor(viewer: Viewer): Promise<PaletteEntry[]> {
  const rows = await db
    .select({
      id: submission.id,
      name: SUBMISSION_NAME,
      repoFullName: submission.repoFullName,
      track: SUBMISSION_TRACK,
      submitterLogin: submission.submitterLogin,
      tableLabel: submission.tableLabel,
    })
    .from(submission)
    .orderBy(...TEAM_ORDER);
  return teamEntries(rows, can(viewer, { submission: ["read"] }));
}

async function staffFor(viewer: Viewer): Promise<PaletteEntry[]> {
  if (!can(viewer, { user: ["list", "set-role"] })) return [];
  const people = await listPeople({ q: "", find: false, adminIds: ADMIN_USER_IDS });
  return staffEntries(people.map((person) => ({ ...person, roles: staffRolesOf(person, ADMIN_USER_IDS) })));
}

/**
 * The command palette's teams and people for the viewer: every team for staff who may read the directory, linking to
 * its page for those who may open it, and staff for admins. Pages come from the layout, not from here.
 */
export async function loadSearchIndex(): Promise<SearchIndex> {
  const viewer = await staffViewer({ team: ["read"] });
  if (!viewer) throw new Error("Not allowed");
  const [teams, staff] = await Promise.all([teamsFor(viewer), staffFor(viewer)]);
  return { teams, staff };
}
