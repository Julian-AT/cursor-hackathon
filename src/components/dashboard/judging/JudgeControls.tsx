"use client";

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useState } from "react";
import { releaseJudge, setPitchOrder, setPresence } from "@/app/backstage/(app)/admin/judging/actions";
import { InlineConfirm, Outcome, useAction } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";

/** Ticked when the judge is here; Distribute then uses only ticked judges. */
export function PresenceToggle({ judgeId, judge, present }: { judgeId: string; judge: string; present: boolean }) {
  const { pending, result, run } = useAction();
  return (
    <span className="inline-flex items-center gap-1">
      <Checkbox aria-label={`${judge} is here`} checked={present} disabled={pending} onCheckedChange={(on) => run(() => setPresence(judgeId, on === true))} />
      {result && !result.ok ? <Outcome result={result} /> : null}
    </span>
  );
}

/** A no-show: hands back the judge's open teams. */
export function ReleaseButton({ judgeId }: { judgeId: string }) {
  return <InlineConfirm action={() => releaseJudge(judgeId)} label="Release" confirmLabel="Release open teams" />;
}

/** Reorders the finalists; judges' final queues and the MC sheet follow. */
export function PitchOrder({ finalists }: { finalists: { id: string; name: string; track: string }[] }) {
  const [order, setOrder] = useState(finalists);
  const { pending, result, run } = useAction();
  const changed = order.some((team, index) => team.id !== finalists[index]?.id);
  const move = (index: number, by: number) => {
    const next = [...order];
    const [team] = next.splice(index, 1);
    next.splice(index + by, 0, team);
    setOrder(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <ol className="divide-y divide-v-line border-y border-v-line text-[13px]">
        {order.map((team, index) => (
          <li key={team.id} className="flex h-10 items-center gap-3">
            <span className="w-5 text-right text-muted-foreground tabular-nums">{index + 1}</span>
            <span className="min-w-0 flex-1 truncate">{team.name}</span>
            <span className="text-muted-foreground">{team.track}</span>
            <Button variant="ghost" size="icon-sm" aria-label={`Move ${team.name} up`} disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUpIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Move ${team.name} down`} disabled={index === order.length - 1} onClick={() => move(index, 1)}>
              <ArrowDownIcon />
            </Button>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-3">
        <Button size="sm" disabled={!changed || pending} onClick={() => run(() => setPitchOrder(order.map((team) => team.id)))}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Save order
        </Button>
        <Outcome result={result} />
      </div>
    </div>
  );
}
