"use client";

import { ArrowLeftIcon, ArrowRightIcon, MaximizeIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { publishResults } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { prizeFor, type Prizes } from "@/lib/event-settings";
import type { ResultTeam, RevealStep } from "@/lib/judging/results";
import { cn } from "@/lib/utils";

const PLACES = ["", "First place", "Second place", "Third place"];
const FINAL_TAB = "/backstage/admin/judging?tab=final";

function Team({ team, compact }: { team: ResultTeam; compact: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 tab:gap-3">
      <p
        className={cn(
          "leading-[1.05] tracking-[-0.02em] text-balance",
          compact ? "text-[clamp(1.75rem,0.75rem+3.5vw,5rem)]" : "text-[clamp(2.25rem,0.75rem+5vw,7rem)]",
        )}
      >
        {team.name}
      </p>
      <p className="text-[clamp(0.875rem,0.7rem+0.7vw,1.5rem)] text-balance text-muted-foreground">
        {team.members.map((login) => `@${login}`).join("  ·  ")}
      </p>
    </div>
  );
}

function Teams({ teams }: { teams: ResultTeam[] }) {
  return (
    <div className="flex flex-col gap-8 tab:gap-12">
      {teams.map((team) => (
        <Team key={team.submissionId} team={team} compact={teams.length > 2} />
      ))}
    </div>
  );
}

/**
 * The closing ceremony on a projector: → (or space) reveals the next winner, ← goes back, F goes full screen. Track
 * winners first, then third, second and first place. `published` false offers "Publish to /results" at the end.
 */
interface RevealStageProps {
  steps: RevealStep[];
  published: boolean;
  /** `resultsFingerprint()` of the shown winners: publishing refuses if the scores changed since. */
  fingerprint: string;
  /** Why publishing can't happen yet, shown before the ceremony starts. */
  blocker: string | null;
  /** Scores still missing; publishing then needs "Publish anyway". */
  missing: string | null;
  /** Named prizes: a track's under its step title, the overall winner's under first place. */
  prizes?: Prizes;
}

export function RevealStage({ steps, published, fingerprint, blocker, missing, prizes = {} }: RevealStageProps) {
  const [index, setIndex] = useState(-1);
  const step = index >= 0 ? steps[index] : null;
  const prize = step === null ? null : prizeFor(prizes, step.kind === "track" ? step.track : step.place === 1 ? "Overall winner" : null);
  const last = index === steps.length - 1;

  const move = useCallback((by: number) => setIndex((current) => Math.min(steps.length - 1, Math.max(-1, current + by))), [steps.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("button, a, input, textarea, select, [role=alertdialog], [role=dialog]")) return;
      if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") {
        event.preventDefault();
        move(1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "f") {
        void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-[clamp(1.5rem,1rem+2vw,3.5rem)] px-6 pt-16 pb-28 text-center tab:px-12">
      <div className="flex flex-col items-center gap-2">
        <p className="text-[clamp(0.75rem,0.6rem+0.5vw,1.25rem)] tracking-[0.2em] text-balance text-muted-foreground uppercase">
          {step === null ? "Cursor Hackathon Vienna" : step.kind === "track" ? step.track : (PLACES[step.place] ?? `Place ${step.place}`)}
        </p>
        {prize ? <p className="text-[clamp(1rem,0.8rem+0.8vw,1.75rem)] text-balance">{prize.name}</p> : null}
      </div>
      {step === null ? (
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-[clamp(3rem,1rem+8vw,11rem)] leading-[0.95] tracking-[-0.03em] text-balance">The winners</h1>
          {!published && (blocker || missing) ? (
            <p className="max-w-md text-sm text-balance text-destructive">
              {blocker ?? `${missing}: publishing at the end needs "Publish anyway".`}
              {blocker ? (
                <>
                  {" "}
                  <Link href={FINAL_TAB} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
                    Open Judging
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : step.kind === "track" ? (
        step.winners.length ? (
          <Teams teams={step.winners} />
        ) : (
          <p className="text-[clamp(1.5rem,1rem+2vw,3rem)] text-balance text-muted-foreground">No winner in this track</p>
        )
      ) : (
        <Teams teams={step.teams} />
      )}

      <nav
        aria-label="Reveal"
        className="absolute inset-x-0 bottom-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-3 text-sm text-muted-foreground opacity-40 transition-opacity duration-150 focus-within:opacity-100 hover:opacity-100 tab:px-6 tab:py-4"
      >
        <Link href={FINAL_TAB} className={buttonVariants({ variant: "ghost", size: "sm", className: "justify-self-start" })}>
          <ArrowLeftIcon data-icon="inline-start" />
          Backstage
        </Link>
        <span className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Back"
            onClick={(event) => {
              move(-1);
              event.currentTarget.blur();
            }}
          >
            <ArrowLeftIcon />
          </Button>
          <span className="min-w-10 num">
            {index + 1}/{steps.length}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next"
            onClick={(event) => {
              move(1);
              event.currentTarget.blur();
            }}
          >
            <ArrowRightIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Full screen"
            onClick={(event) => {
              // Off the button, so the arrow keys drive the stage again.
              event.currentTarget.blur();
              void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
            }}
          >
            <MaximizeIcon />
          </Button>
        </span>
        <span className="justify-self-end">
          {last && !published && !blocker ? (
            missing ? (
              <ConfirmDialog
                action={publishResults.bind(null, true, fingerprint)}
                label="Publish anyway…"
                title="Publish with scores missing?"
                consequence={`${missing}. /results shows these winners to everyone.`}
                variant="outline"
              />
            ) : (
              <ConfirmDialog
                action={publishResults.bind(null, false, fingerprint)}
                label="Publish to /results"
                title="Publish the results?"
                consequence="/results shows these winners to everyone."
                variant="outline"
              />
            )
          ) : published ? (
            <span className="whitespace-nowrap">Live on /results</span>
          ) : null}
        </span>
      </nav>
    </main>
  );
}
