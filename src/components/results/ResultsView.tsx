import { EYEBROW } from "@/components/submit/styles";
import type { PublishedResults, ResultTeam } from "@/lib/judging/results";

const PLACES = ["First place", "Second place", "Third place"];

function Team({ team, showTrack = true }: { team: ResultTeam; showTrack?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-lg text-foreground">{team.name}</p>
      <p className="truncate text-sm text-muted-foreground">
        {team.members.map((login) => `@${login}`).join(", ")}
        {showTrack && team.track ? ` · ${team.track}` : ""}
      </p>
      <a href={`https://github.com/${team.repoFullName}`} target="_blank" rel="noreferrer" className="self-start font-mono text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        {team.repoFullName}
      </a>
    </div>
  );
}

/** The published winners; shared by the public /results page and the dashboard. */
export function ResultsView({ results }: { results: PublishedResults }) {
  return (
    <div className="flex flex-col gap-10">
      {results.overall.length > 0 ? (
        <section aria-labelledby="overall-heading" className="flex flex-col gap-4">
          <h2 id="overall-heading" className={EYEBROW}>
            Overall
          </h2>
          <ol className="flex flex-col divide-y divide-v-line rounded-xl ring-1 ring-v-line">
            {results.overall.map(({ place, team }) => (
              <li key={team.submissionId} className="flex items-start gap-5 px-5 py-5">
                <span className="w-24 shrink-0 font-mono text-xs leading-7 tracking-[0.06em] text-muted-foreground uppercase">{PLACES[place - 1] ?? `Place ${place}`}</span>
                <Team team={team} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <section aria-labelledby="tracks-heading" className="flex flex-col gap-4">
        <h2 id="tracks-heading" className={EYEBROW}>
          Track winners
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {results.tracks.map(({ track, winners }) => (
            <li key={track} className="flex flex-col gap-3 rounded-xl px-5 py-5 ring-1 ring-v-line">
              <p className="font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase">{track}</p>
              {winners.length ? winners.map((team) => <Team key={team.submissionId} team={team} showTrack={false} />) : <p className="text-sm text-muted-foreground">No winner in this track.</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
