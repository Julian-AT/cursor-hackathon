"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import type { ActionResult } from "@/lib/action-result";
import { loadRefreshTargets, refreshMessage, refreshRepos, saveRepoFacts } from "@/lib/github-facts";

/** Fetches languages, pushes and commits from GitHub for every handed-in team, with each submitter's own token. */
export async function refreshRepoFacts(): Promise<ActionResult> {
  const admin = await assertStaff({ evaluation: ["manage"] });
  const targets = await loadRefreshTargets();
  if (targets.length === 0) return { ok: false, error: "No team has handed in yet." };

  const summary = await refreshRepos(targets, saveRepoFacts);
  const { errors, ...counts } = summary;
  await db.insert(auditLog).values({ actorId: admin.id, action: "github.refresh", targetId: "submissions", data: { ...counts, teams: targets.length, errors: errors.slice(0, 20) } });
  revalidatePath("/backstage/insights");
  revalidatePath("/backstage/participants");

  const message = refreshMessage(summary);
  return summary.refreshed === 0 && (summary.failed > 0 || summary.rateLimited) ? { ok: false, error: message } : { ok: true, message };
}
