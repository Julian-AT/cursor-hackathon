"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import "@/components/sites/verity/verity.css";
import { HelpButton } from "./HelpButton";

interface SubmitShellProps {
  /** Back goes to the previous screen when given, otherwise to the homepage. */
  onBack?: () => void;
  /** Shown when moving forward is allowed: to the next question, up to the first unanswered required one. */
  onNext?: () => void;
  /** 0 to 1; the bar is hidden when undefined. */
  progress?: number;
  /** Where the user is, e.g. "3 / 12", shown small next to Next. */
  step?: string;
  /** A section name shown before the step, e.g. "About your build". */
  section?: string;
  /** A wider column, for the review list. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * The distraction-free frame for /submit: exactly one viewport, never scrolls. A hairline progress bar on the top edge,
 * under it Back on the left and the step with Next on the right, then one column centred on the page.
 */
export function SubmitShell({ onBack, onNext, progress, step, section, wide, children }: SubmitShellProps) {
  const back = (
    <>
      <ChevronLeftIcon data-icon="inline-start" />
      Back
    </>
  );
  return (
    <div className="dark relative flex h-dvh w-full flex-col overflow-hidden bg-background font-sans text-foreground">
      {progress === undefined ? null : (
        <Progress
          value={Math.round(progress * 100)}
          aria-label="Progress"
          className="absolute inset-x-0 top-0 z-20 *:data-[slot=progress-track]:h-0.5 *:data-[slot=progress-track]:rounded-none [&_[data-slot=progress-indicator]]:duration-500 [&_[data-slot=progress-indicator]]:ease-out motion-reduce:[&_[data-slot=progress-indicator]]:transition-none"
        />
      )}
      <header className="flex h-14 w-full shrink-0 items-center justify-between gap-4 px-3">
        {onBack ? (
          <Button variant="ghost" size="sm" onClick={onBack}>
            {back}
          </Button>
        ) : (
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {back}
          </Link>
        )}
        <div className="flex min-w-0 items-center gap-3">
          <HelpButton />
          {step ? (
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {section ? <span className="hidden sm:inline">{section} · </span> : null}
              {step}
            </p>
          ) : null}
          {onNext ? (
            <Button variant="ghost" size="sm" onClick={onNext}>
              Next
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          ) : null}
        </div>
      </header>
      <main className={cn("mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden px-5 pb-[8vh]", wide ? "max-w-[760px]" : "max-w-[640px]")}>
        {/* Auto margins centre the step vertically but collapse to zero when it's taller, so nothing is cut off at the top. */}
        <div className="my-auto flex min-h-0 flex-col">{children}</div>
      </main>
      <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
    </div>
  );
}
