import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { SignInScreen } from "@/components/submit/SignInScreen";
import { SubmitFlow } from "@/components/submit/SubmitFlow";
import { SubmitShell } from "@/components/submit/SubmitShell";
import { EYEBROW, HEADING } from "@/components/submit/styles";
import { buttonVariants } from "@/components/ui/button-variants";
import { db } from "@/db";
import { submission } from "@/db/schema";
import { submissionDeadline } from "@/lib/event-state";
import { deadlineDay } from "@/lib/event-settings";
import { listRepoPicker } from "@/lib/github";
import { getGithubToken, getSession } from "@/lib/session";
import { toAnalysisView } from "@/lib/submission/analysis";
import { isSubmissionOpen } from "@/lib/submission/deadline";
import { payloadAnswers } from "@/lib/submission/fields";
import { clockVienna } from "@/lib/vienna-time";

export const metadata: Metadata = {
  title: "Submit your project",
  description:
    "Submit your Grok Build Hackathon Vienna project: sign in with GitHub, pick your team's repo and answer a few short questions. Open until 18:00 on December 18, 2026.",
  alternates: { canonical: "/submit" },
  openGraph: { url: "/submit", title: "Submit your project — Grok Build Hackathon Vienna" },
};

export default async function SubmitPage() {
  const [session, deadline] = await Promise.all([getSession(), submissionDeadline()]);

  if (!session) {
    return <SubmitShell>{isSubmissionOpen(null, new Date(), deadline) ? <SignInScreen deadline={deadline} /> : <ClosedScreen deadline={deadline} />}</SubmitShell>;
  }

  const [mine] = await db.select().from(submission).where(eq(submission.submitterId, session.user.id));
  const open = isSubmissionOpen(mine?.reopenedUntil ?? null, new Date(), deadline);
  const token = mine ? null : await getGithubToken();
  const picker = token ? await listRepoPicker(token) : undefined;

  return (
    <SubmitFlow
      userName={session.user.name}
      repoFullName={mine?.repoFullName ?? null}
      picker={picker}
      initialAnalysis={toAnalysisView(mine?.analysis ?? null, mine?.payload.ai.questions ?? [])}
      initialSuggestions={mine && mine.payload.suggestions?.repo === mine.repoFullName ? mine.payload.suggestions.values : {}}
      initialAnswers={mine ? payloadAnswers(mine.payload) : {}}
      initiallySubmitted={mine?.status === "submitted"}
      initialSubmittedAt={mine?.submittedAt?.toISOString() ?? null}
      open={open}
      deadline={deadline}
    />
  );
}

function ClosedScreen({ deadline }: { deadline: string }) {
  return (
    <section aria-labelledby="closed-heading" className="flex flex-col items-start gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>Submit</p>
        <h1 id="closed-heading" className={HEADING}>
          Submissions are closed.
        </h1>
        <p className="text-base text-muted-foreground">The build ended at {clockVienna(new Date(deadline))} on {deadlineDay(deadline)}. Thanks to every team that shipped something.</p>
      </div>
      <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
        Back to the event
      </Link>
    </section>
  );
}
