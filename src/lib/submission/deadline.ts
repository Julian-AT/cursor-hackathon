import { SUBMISSION_DEADLINE } from "@/lib/site";

/** Open before the deadline, and after it while an admin unlock (`submission.reopened_until`) lasts. */
export function isSubmissionOpen(reopenedUntil: Date | null = null, now: Date = new Date(), deadline: string = SUBMISSION_DEADLINE): boolean {
  const time = now.getTime();
  return time < new Date(deadline).getTime() || (reopenedUntil !== null && time < reopenedUntil.getTime());
}
