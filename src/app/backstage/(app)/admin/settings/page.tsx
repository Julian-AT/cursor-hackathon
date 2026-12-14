import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RunOfShow } from "@/components/dashboard/RunOfShow";
import { Section } from "@/components/dashboard/Section";
import { DeadlineForm } from "@/components/dashboard/settings/DeadlineForm";
import { PrizesForm } from "@/components/dashboard/settings/PrizesForm";
import { RunOfShowEditor } from "@/components/dashboard/settings/RunOfShowEditor";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStaff } from "@/lib/access";
import { effectiveDeadline } from "@/lib/event-settings";
import { countDrafts, getEventState } from "@/lib/event-state";
import { CRITERIA } from "@/lib/judging/criteria";
import { DEFAULT_RUN_OF_SHOW } from "@/lib/schedule";
import { TRACK_TITLES } from "@/lib/tracks";
import { formatVienna } from "@/lib/vienna-time";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireStaff({ evaluation: ["manage"] });
  const [state, drafts] = await Promise.all([getEventState(), countDrafts()]);
  const deadline = effectiveDeadline(state.deadlineOverride);
  const runOfShow = state.runOfShow ?? DEFAULT_RUN_OF_SHOW;
  const now = new Date();

  return (
    <>
      <PageHeader title="Settings" meta={`Deadline ${formatVienna(new Date(deadline))}`} />
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
            <Section
              title="Run of show"
              meta={state.runOfShow ? "Edited" : "Default"}
              description="The day on the Now page, in Vienna time. Keep the items in time order; the last one marks the end."
            >
              <RunOfShowEditor key={state.runOfShow ? "edited" : "default"} items={runOfShow} isDefault={state.runOfShow === null} />
            </Section>
            <Section title="Prizes" description="Shown on the MC sheet and in the reveal. Leave a prize empty to hide it.">
              <PrizesForm prizes={state.prizes} />
            </Section>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <Section title="Submission deadline" description="When teams can no longer edit or hand in. Single-team unlocks still work after it.">
              <DeadlineForm key={state.deadlineOverride ? "moved" : "planned"} deadline={deadline} overridden={state.deadlineOverride !== null} drafts={drafts} />
            </Section>
            <RunOfShow items={runOfShow} now={now} />
            <Section title="Tracks and criteria" description="Set in code; changing them mid-event would re-rank scores.">
              <div className="flex flex-col gap-4">
                <ul aria-label="Tracks" className="flex flex-wrap gap-1.5">
                  {TRACK_TITLES.map((track) => (
                    <li key={track}>
                      <Badge variant="outline">{track}</Badge>
                    </li>
                  ))}
                </ul>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-0">Criterion</TableHead>
                      <TableHead className="pr-0 text-right">Weight</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {CRITERIA.map((criterion) => (
                      <TableRow key={criterion.id} className="hover:bg-transparent">
                        <TableCell className="pl-0 whitespace-normal">
                          <span className="block">{criterion.label}</span>
                          <span className="block text-xs text-pretty text-muted-foreground">{criterion.help}</span>
                        </TableCell>
                        <TableCell className="num pr-0 text-right align-top">{criterion.weight}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Section>
          </div>
        </div>
      </PageBody>
    </>
  );
}
