"use client";

import { ArrowLeftIcon, ArrowRightIcon, MaximizeIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { publishResults } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import type { ResultTeam, RevealStep } from "@/lib/judging/results";

const PLACES = ["", "First place", "Second place", "Third place"];

function Team({ team }: { team: ResultTeam }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p className="text-5xl leading-tight tracking-[-0.02em] text-balance tab:text-7xl">{team.name}</p>
      <p className="text-lg text-muted-foreground tab:text-xl">{team.members.map((login) => `@${login}`).join("  ·  ")}</p>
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
}

export function RevealStage({ steps, published, fingerprint, blocker, missing }: RevealStageProps) {
  const [index, setIndex] = useState(-1);
  const step = index >= 0 ? steps[index] : null;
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
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-10 px-8 py-16">
      <p className="text-sm tracking-[0.2em] text-muted-foreground uppercase">
        {step === null ? "Cursor Hackathon Vienna" : step.kind === "track" ? step.track : (PLACES[step.place] ?? `Place ${step.place}`)}
      </p>
      {step === null ? (
        <div className="flex flex-col items-center gap-6">
          <p className="text-6xl tracking-[-0.02em] tab:text-8xl">The winners</p>
          {!published && (blocker || missing) ? <p className="text-sm text-destructive">{blocker ?? `${missing}: publishing at the end needs "Publish anyway".`}</p> : null}
        </div>
      ) : step.kind === "track" ? (
        step.winners.length ? (
          <div className="flex flex-col gap-10">
            {step.winners.map((team) => (
              <Team key={team.submissionId} team={team} />
            ))}
          </div>
        ) : (
          <p className="text-3xl text-muted-foreground">No winner in this track</p>
        )
      ) : (
        <div className="flex flex-col gap-10">
          {step.teams.map((team) => (
            <Team key={team.submissionId} team={team} />
          ))}
        </div>
      )}

      <nav aria-label="Reveal" className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-6 py-4 text-sm text-muted-foreground opacity-40 transition-opacity duration-150 hover:opacity-100">
        <Link href="/backstage/admin/judging?tab=final" className="hover:text-foreground">
          Backstage
        </Link>
        <span className="flex items-center gap-2">
          <button type="button" aria-label="Back" onClick={(event) => {
              move(-1);
              event.currentTarget.blur();
            }} className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted">
            <ArrowLeftIcon className="size-4" />
          </button>
          <span className="tabular-nums">
            {index + 1}/{steps.length}
          </span>
          <button type="button" aria-label="Next" onClick={(event) => {
              move(1);
              event.currentTarget.blur();
            }} className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted">
            <ArrowRightIcon className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Full screen"
            onClick={(event) => {
              // Off the button, so the arrow keys drive the stage again.
              event.currentTarget.blur();
              void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
            }}
            className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
          >
            <MaximizeIcon className="size-4" />
          </button>
        </span>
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
        ) : (
          <span className="w-32 text-right">{published ? "Live on /results" : ""}</span>
        )}
      </nav>
    </main>
  );
}
