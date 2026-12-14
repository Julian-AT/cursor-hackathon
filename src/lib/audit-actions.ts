/** What each audit action did, as the second half of "Anna opened judging". */
export const AUDIT_ACTIONS: Record<string, string> = {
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
  "settings.deadline": "moved the submission deadline",
  "settings.run-of-show": "changed the run of show",
  "settings.run-of-show-reset": "reset the run of show",
  "settings.prizes": "changed the prizes",
  "github.refresh": "refreshed repo facts from GitHub",
};

/** "Opened judging", "Invited": an action on its own, for charts and counts. */
export function actionLabel(action: string): string {
  const text = AUDIT_ACTIONS[action] ?? action;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
