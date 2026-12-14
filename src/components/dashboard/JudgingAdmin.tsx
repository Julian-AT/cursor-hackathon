"use client";

import { ShuffleIcon, UserPlusIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { assignJudge, distributeJudges, reopenEvaluation, revokeEvaluation, setFinalists } from "@/app/backstage/(app)/admin/judging/actions";
import { InlineConfirm, Outcome, useAction } from "@/components/dashboard/Actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

const PER_TEAM = ["1", "2", "3", "4", "5"];

export function DistributeForm() {
  const [perTeam, setPerTeam] = useState("2");
  const { pending, result, run } = useAction();
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={perTeam} onValueChange={(value) => value && setPerTeam(value)}>
          <SelectTrigger aria-label="Judges per team" className="w-32">
            <SelectValue>{(value: string) => `${value} per team`}</SelectValue>
          </SelectTrigger>
          <SelectContent className="dark p-1 font-sans">
            {PER_TEAM.map((n) => (
              <SelectItem key={n} value={n}>
                {n} per team
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button disabled={pending} onClick={() => run(() => distributeJudges(Number(perTeam)))}>
          {pending ? <Spinner data-icon="inline-start" /> : <ShuffleIcon data-icon="inline-start" />}
          Distribute
        </Button>
        <span className="text-sm text-muted-foreground">Fills gaps, keeps existing scores.</span>
      </div>
      <Outcome result={result} />
    </div>
  );
}

interface Option {
  id: string;
  label: string;
}

export function AssignForm({ judges, teams }: { judges: Option[]; teams: Option[] }) {
  const [judgeId, setJudgeId] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const { pending, result, run } = useAction();
  const label = (options: Option[], id: string | null, empty: string) => options.find((o) => o.id === id)?.label ?? empty;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (judgeId && teamId) run(() => assignJudge(judgeId, teamId));
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={judgeId} onValueChange={setJudgeId}>
          <SelectTrigger aria-label="Judge" className="w-full sm:w-56">
            <SelectValue>{(id: string | null) => label(judges, id, "Judge")}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} className="dark p-1 font-sans">
            {judges.map((judge) => (
              <SelectItem key={judge.id} value={judge.id}>
                {judge.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={teamId} onValueChange={setTeamId}>
          <SelectTrigger aria-label="Team" className="w-full sm:w-72">
            <SelectValue>{(id: string | null) => label(teams, id, "Team")}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} className="dark max-h-80 p-1 font-sans">
            {teams.map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="outline" disabled={pending || !judgeId || !teamId}>
          {pending ? <Spinner data-icon="inline-start" /> : <UserPlusIcon data-icon="inline-start" />}
          Assign
        </Button>
      </div>
      <Outcome result={result} />
    </form>
  );
}

export function AssignmentActions({ evaluationId, final }: { evaluationId: string; final: boolean }) {
  const { pending, result, run } = useAction();
  return (
    <span className="inline-flex items-start justify-end gap-1">
      {final ? (
        <span className="inline-flex flex-col items-end gap-1">
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => reopenEvaluation(evaluationId))}>
            Reopen
          </Button>
          {result && !result.ok ? <Outcome result={result} /> : null}
        </span>
      ) : null}
      <InlineConfirm action={() => revokeEvaluation(evaluationId)} label="Revoke" confirmLabel="Confirm revoke" />
    </span>
  );
}

interface Candidate {
  id: string;
  label: string;
  /** "88.0%", or null before any final score. */
  score: string | null;
  track: string;
  rank: number | null;
  /** Not every judge has finalized: its rank may still move. */
  partial: boolean;
}

interface FinalistsFormProps {
  candidates: Candidate[];
  selected: string[];
  locked: boolean;
  /** `topPerTrack()` for 1, 2 and 3: the teams ranked n or better in their track, ties included. */
  top: Record<1 | 2 | 3, string[]>;
}

/** Finalist picker: tick teams by hand, or fill in the top N of every track. */
export function FinalistsForm({ candidates, selected, locked, top }: FinalistsFormProps) {
  const [picked, setPicked] = useState<string[]>(selected);
  const { pending, result, run } = useAction();
  const tracks = [...new Set(candidates.map((c) => c.track))];
  const partial = candidates.filter((c) => c.partial && picked.includes(c.id)).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Top</span>
        {([1, 2, 3] as const).map((n) => (
          <Button key={n} variant="outline" size="sm" disabled={locked} onClick={() => setPicked(top[n])}>
            {n}
          </Button>
        ))}
        <Button variant="ghost" size="sm" disabled={locked} onClick={() => setPicked([])}>
          Clear
        </Button>
      </div>
      <div className="grid gap-x-8 gap-y-6 desk:grid-cols-2">
        {tracks.map((track) => (
          <fieldset key={track} className="flex min-w-0 flex-col">
            <legend className="mb-1 text-sm font-medium">{track}</legend>
            {candidates
              .filter((c) => c.track === track)
              .map((c) => (
                <label key={c.id} className="flex min-h-10 items-center gap-2 border-b border-border text-[13px] last:border-b-0">
                  <Checkbox disabled={locked} checked={picked.includes(c.id)} onCheckedChange={(on) => setPicked(on ? [...picked, c.id] : picked.filter((id) => id !== c.id))} />
                  <span className="w-6 shrink-0 text-right text-muted-foreground num">{c.rank ?? "—"}</span>
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  {c.partial ? (
                    <Badge variant="outline" className="text-muted-foreground" title="Not fully scored: its rank may still move">
                      Partial
                    </Badge>
                  ) : null}
                  <span className="w-12 shrink-0 text-right num">{c.score ?? "—"}</span>
                </label>
              ))}
          </fieldset>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant={locked ? "outline" : "default"} disabled={pending || locked} onClick={() => run(() => setFinalists(picked))}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Save
        </Button>
        <span className="text-sm text-muted-foreground num">{picked.length} selected</span>
        {partial ? <span className="text-sm text-destructive">{partial} picked {partial === 1 ? "team isn't" : "teams aren't"} fully scored</span> : null}
        <Outcome result={result} />
      </div>
    </div>
  );
}
