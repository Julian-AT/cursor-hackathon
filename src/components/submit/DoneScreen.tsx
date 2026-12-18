import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { CryptoHubCallToAction } from "./CryptoHub";
import { EYEBROW, HEADING } from "./styles";

const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" });

interface DoneScreenProps {
  projectName: string;
  submittedAt: string | null;
  onReview: () => void;
  /** The effective deadline (ISO). */
  deadline?: string;
  /** The project is in the Crypto challenge, so it must also be submitted on the sponsor's hub. */
  cryptoHub?: boolean;
}

export function DoneScreen({ projectName, submittedAt, onReview, deadline = SUBMISSION_DEADLINE, cryptoHub = false }: DoneScreenProps) {
  return (
    <section aria-labelledby="done-heading" className="flex flex-col items-start gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>Submitted</p>
        <h2 id="done-heading" className={HEADING}>
          {projectName ? `${projectName} is in.` : "You're in."}
        </h2>
        <p className="max-w-[48ch] text-base text-muted-foreground">
          {submittedAt ? `Saved at ${TIME.format(new Date(submittedAt))}. ` : null}
          You can change your answers until {TIME.format(new Date(deadline))}. Good luck with the demo.
        </p>
      </div>
      {cryptoHub ? <CryptoHubCallToAction /> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="lg" onClick={onReview}>
          Review answers
        </Button>
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          Back to the event
        </Link>
      </div>
    </section>
  );
}
