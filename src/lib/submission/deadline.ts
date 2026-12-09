import { SUBMISSION_DEADLINE } from "@/lib/site";

export function isSubmissionOpen(now: Date = new Date(), deadline: string = SUBMISSION_DEADLINE): boolean {
  return now.getTime() < new Date(deadline).getTime();
}
