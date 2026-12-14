import Link from "next/link";
import { setJudgingOpen, startFinal } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import { buttonVariants } from "@/components/ui/button-variants";
import type { NextStep } from "@/lib/judging/publication";

/** The one primary button for the next step of the day, behind a confirm; reopening judging is the only way back. */
export function PhaseControl({ next, canReopen }: { next: NextStep; canReopen: boolean }) {
  const reopen = canReopen ? (
    <ConfirmDialog
      key="reopen"
      action={setJudgingOpen.bind(null, true)}
      label="Reopen judging"
      title="Reopen judging?"
      consequence="Judges can change track scores again until you close it."
      variant="ghost"
    />
  ) : null;
  switch (next.step) {
    case "done":
      return null;
    case "publish":
      return (
        <>
          <ConfirmDialog
            key="reopen-final"
            action={setJudgingOpen.bind(null, true)}
            label="Reopen final scoring"
            title="Reopen final scoring?"
            consequence="Judges can change final scores again until you close it."
            variant="ghost"
          />
          <Link href="/backstage/admin/judging?tab=final" className={buttonVariants({ size: "sm" })}>
            {next.label}
          </Link>
        </>
      );
    case "pick-finalists":
      return (
        <>
          {reopen}
          <Link href="/backstage/admin/judging?tab=final" className={buttonVariants({ size: "sm" })}>
            {next.label}
          </Link>
        </>
      );
    case "start-final":
      return (
        <>
          {reopen}
          <ConfirmDialog key={next.step} action={startFinal} label={next.label} title={next.title} consequence={next.consequence} />
        </>
      );
    default: {
      const open = next.step === "open-judging" || next.step === "open-final";
      return (
        <ConfirmDialog
          key={next.step}
          action={setJudgingOpen.bind(null, open)}
          label={next.label}
          title={next.title}
          consequence={next.consequence}
          variant={open ? "default" : "outline"}
        />
      );
    }
  }
}
