"use client";

import { RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { refreshRepoFacts } from "@/app/backstage/(app)/participants/actions";
import { Outcome, useAction } from "@/components/dashboard/Actions";
import { AreaTimeline, Bars } from "@/components/dashboard/insights/Charts";
import { Section } from "@/components/dashboard/Section";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { RepoInsightsData } from "@/lib/github-facts";

type LanguageView = "teams" | "share";

const STALLED_PREVIEW = 8;

function RefreshButton() {
  const { pending, result, run } = useAction();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant="outline" size="sm" disabled={pending} onClick={() => run(refreshRepoFacts)}>
        {pending ? <Spinner data-icon="inline-start" /> : <RefreshCwIcon data-icon="inline-start" />}
        {pending ? "Fetching…" : "Refresh repo facts"}
      </Button>
      <Outcome result={result} />
    </span>
  );
}

/**
 * Languages, commits per hour and stalled teams from the handed-in teams' GitHub repos. Takes plain values from
 * `loadRepoInsights`; `canRefresh` (admins) adds the button that fetches fresh facts.
 */
export function RepoInsights({ data, canRefresh }: { data: RepoInsightsData; canRefresh: boolean }) {
  const [view, setView] = useState<LanguageView>("teams");
  const [showAll, setShowAll] = useState(false);
  const stalled = showAll ? data.stalled : data.stalled.slice(0, STALLED_PREVIEW);
  const coverage =
    data.total === 0
      ? "No team has handed in yet."
      : `GitHub facts for ${data.covered} of ${data.total} handed-in teams${data.fetchedAt ? ` · newest from ${data.fetchedAt}` : " · not fetched yet"}.`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="num pt-1.5 text-sm text-muted-foreground">{coverage}</p>
        {canRefresh ? <RefreshButton /> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Languages"
          description={view === "teams" ? "Teams whose repo has code in each language." : "Share of all code, by bytes."}
          action={
            <ToggleGroup
              aria-label="Measure"
              value={[view]}
              onValueChange={(next) => {
                if (next[0] === "teams" || next[0] === "share") setView(next[0]);
              }}
              variant="outline"
              size="sm"
              spacing={0}
            >
              <ToggleGroupItem value="teams" className="font-normal text-muted-foreground data-pressed:bg-secondary data-pressed:text-foreground">
                Teams
              </ToggleGroupItem>
              <ToggleGroupItem value="share" className="font-normal text-muted-foreground data-pressed:bg-secondary data-pressed:text-foreground">
                Code %
              </ToggleGroupItem>
            </ToggleGroup>
          }
        >
          {view === "teams" ? (
            <Bars
              data={data.languagesByTeams.map((row) => ({ ...row }))}
              category="language"
              series={[{ key: "teams", label: "Teams", color: "var(--chart-1)" }]}
              horizontal
              empty="No repo facts yet."
            />
          ) : (
            <Bars
              data={data.languagesByShare.map((row) => ({ ...row }))}
              category="language"
              series={[{ key: "share", label: "% of code", color: "var(--chart-3)" }]}
              horizontal
              empty="No repo facts yet."
            />
          )}
        </Section>
        <Section title="Commits per hour" description="On the default branches since the start, at most 100 per team, in event time.">
          <AreaTimeline
            data={data.activity.map((row) => ({ ...row }))}
            series={[{ key: "commits", label: "Commits", color: "var(--chart-2)" }]}
            empty={data.phase === "before" ? "The event hasn't started yet." : "No commits yet."}
          />
        </Section>
      </div>
      <Section
        title="Stalled teams"
        meta={data.phase === "during" ? data.stalled.length : null}
        description="Handed-in teams without a push in the last two hours, quietest first."
      >
        {data.phase !== "during" ? (
          <p className="text-sm text-muted-foreground">{data.phase === "before" ? "Shows up once the event has started." : "The event is over."}</p>
        ) : data.stalled.length === 0 ? (
          <p className="text-sm text-muted-foreground">Every team with repo facts pushed in the last two hours.</p>
        ) : (
          <ItemGroup className="gap-2">
            {stalled.map((team) => (
              <Item key={team.id} variant="outline" size="sm" render={<Link href={`/backstage/admin/submissions/${team.id}`} />}>
                <ItemContent className="min-w-0">
                  <ItemTitle className="truncate">{team.name}</ItemTitle>
                </ItemContent>
                <ItemActions className="num text-xs text-muted-foreground">Last push {team.lastPush}</ItemActions>
              </Item>
            ))}
            {data.stalled.length > STALLED_PREVIEW ? (
              <Button variant="ghost" size="sm" className="self-start" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show fewer" : `Show all ${data.stalled.length}`}
              </Button>
            ) : null}
          </ItemGroup>
        )}
      </Section>
    </div>
  );
}
