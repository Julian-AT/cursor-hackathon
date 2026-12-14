"use client";

import { reopenEvaluation, revokeEvaluation } from "@/app/backstage/(app)/admin/judging/actions";
import { InlineConfirm, Outcome, useAction } from "@/components/dashboard/Actions";
import { Dot } from "@/components/dashboard/StatusDots";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DotState } from "@/lib/judging/progress";

const STATE: Record<DotState, string> = { final: "Final", draft: "Draft", assigned: "To score" };

interface JudgeChipProps {
  evaluationId: string;
  judge: string;
  state: DotState;
  /** "48%" once final. */
  score: string | null;
  /** Reopen and revoke are refused for track scores once the final has started. */
  canReopen: boolean;
}

/** "Ada ● 48%": a judge on a team, with Reopen and Revoke one click away. */
export function JudgeChip({ evaluationId, judge, state, score, canReopen }: JudgeChipProps) {
  const { pending, result, run } = useAction();
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[13px] ring-1 ring-v-line transition-colors duration-150 hover:bg-muted"
          />
        }
      >
        <Dot state={state} />
        <span className="max-w-28 truncate">{judge}</span>
        {score ? <span className="text-muted-foreground tabular-nums">{score}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="dark w-56 font-sans">
        <p className="text-sm">
          {judge} · <span className="text-muted-foreground">{STATE[state]}</span>
        </p>
        <div className="flex items-start justify-end gap-1">
          {state === "final" && canReopen ? (
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => reopenEvaluation(evaluationId))}>
              Reopen
            </Button>
          ) : null}
          {canReopen ? <InlineConfirm action={() => revokeEvaluation(evaluationId)} label="Revoke" confirmLabel="Confirm revoke" /> : <span className="text-xs text-muted-foreground">Frozen: the final has started</span>}
        </div>
        {result && !result.ok ? <Outcome result={result} /> : null}
      </PopoverContent>
    </Popover>
  );
}
