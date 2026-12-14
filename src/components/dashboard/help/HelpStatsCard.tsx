import { Bars } from "@/components/dashboard/insights/Charts";
import { Section } from "@/components/dashboard/Section";
import type { HelpStats } from "@/lib/help/stats";
import { trackShort } from "@/lib/tracks";

function minutes(value: number | null): string {
  return value === null ? "–" : `${Math.round(value)} min`;
}

/** The help queue for Insights: where it stands, how fast mentors get there, and when and where teams asked. */
export function HelpStatsCard({ stats }: { stats: HelpStats }) {
  const figures = [
    { label: "Waiting now", value: stats.open, hint: stats.oldestOpenMinutes === null ? "Nobody" : `Oldest ${minutes(stats.oldestOpenMinutes)}` },
    { label: "With a mentor", value: stats.claimed, hint: `${stats.done} done of ${stats.total}` },
    { label: "Wait to claim", value: minutes(stats.medianWaitMinutes), hint: "Median" },
    { label: "Asked to done", value: minutes(stats.medianToDoneMinutes), hint: "Median" },
  ];
  return (
    <Section title="Help queue" meta={stats.total || undefined} description="Requests per hour, in event time. Cancelled ones don't count.">
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {figures.map((figure) => (
            <div key={figure.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{figure.label}</dt>
              <dd className="num text-xl font-semibold tracking-tight">{figure.value}</dd>
              <dd className="num text-xs text-muted-foreground">{figure.hint}</dd>
            </div>
          ))}
        </dl>
        <Bars data={stats.perHour.map((row) => ({ ...row }))} category="hour" series={[{ key: "n", label: "Requests", color: "var(--chart-2)" }]} empty="Nobody has asked for help yet." />
        {stats.perTrack.length > 0 ? (
          <p className="num text-xs text-muted-foreground">
            {stats.perTrack.map((row) => `${trackShort(row.track)} ${row.n}`).join(" · ")}
          </p>
        ) : null}
      </div>
    </Section>
  );
}
