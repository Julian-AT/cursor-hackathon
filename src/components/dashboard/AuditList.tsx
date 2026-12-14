import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { clockVienna, formatVienna, relativeVienna } from "@/lib/vienna-time";

export interface AuditEntry {
  id: string;
  action: string;
  targetId: string;
  reason: string | null;
  data: Record<string, unknown> | null;
  createdAt: Date;
  actorName: string | null;
  targetName: string | null;
}

const ACTIONS: Record<string, string> = {
  "submission.correct": "corrected",
  "submission.unlock": "unlocked",
  "submission.lock": "locked",
  "submission.table": "set the table of",
  "user.invite": "invited",
  "user.access": "changed the access of",
  "judging.open": "opened judging",
  "judging.close": "closed judging",
  "judging.distribute": "distributed judges",
  "judging.assign": "assigned a judge",
  "judging.revoke": "revoked an assignment",
  "judging.reopen": "reopened an evaluation",
  "judging.recuse": "handed back a team they know",
  "judging.release": "released a judge's open teams",
  "judging.present": "marked a judge present",
  "judging.absent": "marked a judge absent",
  "judging.pitch-order": "changed the pitch order",
  "judging.withdraw": "withdrew a team from judging",
  "judging.restore": "put a team back into judging",
  "judging.reset-track": "reset the track round",
  "submission.bulk-unlock": "unlocked teams in bulk",
  "notice.post": "posted the notice",
  "notice.clear": "cleared the notice",
  "judging.finalists": "picked the finalists",
  "judging.final": "started the final",
  "judging.reset-final": "reset the final",
  "results.publish": "published the results",
  "results.unpublish": "unpublished the results",
};

function describe(entry: AuditEntry): string {
  const field = typeof entry.data?.field === "string" ? ` ${entry.data.field.split(".").at(-1)}` : "";
  const after = entry.data?.after;
  const shown = after === null || after === undefined ? "nothing" : Array.isArray(after) ? after.join(", ") : String(after);
  if (entry.action === "submission.correct") return `${field.trim()} → ${shown}`;
  if (entry.action === "submission.table") return `table → ${shown}`;
  if (entry.action === "submission.unlock" && typeof after === "string") return `until ${formatVienna(new Date(after))}`;
  if (entry.action === "user.invite" && Array.isArray(entry.data?.roles)) return `as ${entry.data.roles.join(", ")}`;
  if (entry.action === "user.access") return `roles → ${shown}`;
  if (entry.action === "judging.distribute" && typeof entry.data?.added === "number") return `${entry.data.added} added, ${entry.data.perTeam} per team`;
  if (entry.action === "submission.bulk-unlock" && typeof entry.data?.until === "string") return `${entry.data.count} teams until ${clockVienna(new Date(entry.data.until))}`;
  if (entry.action === "notice.post" && typeof entry.data?.text === "string") return entry.data.text;
  return "";
}

/** The account or team an entry is about; judging, notice and bulk entries name theirs in the detail. */
function target(entry: AuditEntry, link: boolean): ReactNode {
  if (entry.action.startsWith("user.")) return typeof entry.data?.email === "string" ? entry.data.email : "an account";
  if (!entry.action.startsWith("submission.") || entry.action === "submission.bulk-unlock") return null;
  if (!link) return "this team";
  return (
    <Link href={`/backstage/admin/submissions/${entry.targetId}`} className="underline underline-offset-4">
      {entry.targetName ?? "a team"}
    </Link>
  );
}

/** Who changed what, newest first, one line each. `linkTargets` links each entry to its team, for the home page. */
export function AuditList({ entries, linkTargets = false }: { entries: AuditEntry[]; linkTargets?: boolean }) {
  if (entries.length === 0) return <EmptyLine>No changes yet.</EmptyLine>;
  const now = new Date();
  return (
    <ul className="flex flex-col divide-y divide-v-line border-y border-v-line">
      {entries.map((entry) => {
        const detail = describe(entry);
        return (
          <li key={entry.id} className="flex min-h-9 items-baseline gap-3 py-2 text-sm">
            <time dateTime={entry.createdAt.toISOString()} title={formatVienna(entry.createdAt)} className="w-20 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              {relativeVienna(entry.createdAt, now)}
            </time>
            <p className="min-w-0 text-foreground">
              {entry.actorName ?? "Someone"} {ACTIONS[entry.action] ?? entry.action}{" "}
              {target(entry, linkTargets)}
              {detail ? <span className="text-muted-foreground"> · {detail}</span> : null}
              {entry.reason ? <span className="text-muted-foreground"> · “{entry.reason}”</span> : null}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
