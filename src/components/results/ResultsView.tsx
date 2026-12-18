import { ArrowUpRight01Icon, GiftIcon, GithubIcon } from "@hugeicons/core-free-icons";
import { AsciiDivider } from "@/components/sites/verity/AsciiDivider";
import { Icon } from "@/components/sites/verity/Icon";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { Card } from "@/components/sites/verity/Section";
import { Eyebrow, SectionHeading } from "@/components/sites/verity/SectionHeading";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { type Prize, type Prizes, prizeFor } from "@/lib/event-settings";
import type { PublishedResults, ResultTeam } from "@/lib/judging/results";
import { TRACK_TITLES } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import "./results.css";

const PLACES: Record<number, string> = { 1: "Overall winner", 2: "Second place", 3: "Third place" };
const placeLabel = (place: number) => PLACES[place] ?? `Place ${place}`;

interface TrackArt {
  src: string;
  /** Frames in the sheet (8 per row) and playback rate, as on the homepage. */
  frames: number;
  fps: number;
  label: string;
}

/** The homepage's challenge animations, by stored track name. */
const TRACK_ART: Record<string, TrackArt> = {
  [TRACK_TITLES[0]]: { src: "/hackathon/ascii/track-spacexsi.webp", frames: 64, fps: 8, label: "The SpaceX X mark in ASCII characters, with stars drifting behind it and a Starlink satellite train crossing" },
  [TRACK_TITLES[1]]: { src: "/hackathon/ascii/track-mazed.webp", frames: 32, fps: 12, label: "ASCII animation of a voice waveform pulsing as someone speaks" },
  [TRACK_TITLES[2]]: { src: "/hackathon/ascii/track-imploa.webp", frames: 64, fps: 14, label: "ASCII animation of a big terminal prompt breaking into a grid of workspace cards and reassembling" },
  [TRACK_TITLES[3]]: { src: "/hackathon/ascii/track-crypto.webp", frames: 40, fps: 16, label: "ASCII animation of a thick coin with a raised triangle spinning on its edge" },
};

const LINK = "transition-colors duration-150 hover:text-v-fg focus-visible:text-v-fg focus-visible:outline-none";

function Tied() {
  return <span className="rounded-full border border-v-line px-2 py-0.5 font-mono text-xs leading-4 tracking-[0.06em] text-v-muted uppercase">Tied</span>;
}

function Members({ members, center }: { members: string[]; center?: boolean }) {
  if (!members.length) return null;
  return (
    <ul aria-label="Team" className={cn("flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-sm leading-5 text-v-fg/80", center && "justify-center")}>
      {members.map((login) => (
        <li key={login} className="min-w-0">
          <a href={`https://github.com/${login}`} target="_blank" rel="noopener noreferrer" className={cn(LINK, "[overflow-wrap:anywhere] underline-offset-4 hover:underline")}>
            @{login}
          </a>
        </li>
      ))}
    </ul>
  );
}

function RepoLink({ repo }: { repo: string }) {
  return (
    <a
      href={`https://github.com/${repo}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(LINK, "inline-flex max-w-full items-center gap-2 rounded-full border border-v-line bg-v-card-2 py-1.5 pr-3 pl-2.5 font-mono text-sm leading-5 text-v-fg/80 hover:border-v-line-strong")}
    >
      <Icon icon={GithubIcon} size={14} className="shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{repo}</span>
      <Icon icon={ArrowUpRight01Icon} size={14} className="shrink-0 text-v-muted" />
    </a>
  );
}

function Team({ team, size = "md", center, showTrack }: { team: ResultTeam; size?: "md" | "lg"; center?: boolean; showTrack?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4", center ? "items-center text-center" : "items-start")}>
      <div className={cn("flex flex-col gap-2", center && "items-center")}>
        <h3
          className={cn(
            "text-balance text-v-fg [overflow-wrap:anywhere]",
            size === "lg"
              ? "max-w-[30ch] text-[28px] leading-[1.15] tracking-[-0.02em] tab:text-[36px]"
              : "text-[22px] leading-[1.25] tracking-[-0.01em]",
          )}
        >
          {team.name}
        </h3>
        {showTrack && team.track ? <p className="text-sm leading-5 text-v-muted">{team.track}</p> : null}
      </div>
      <Members members={team.members} center={center} />
      <RepoLink repo={team.repoFullName} />
    </div>
  );
}

function PrizeNote({ prize, center }: { prize: Prize; center?: boolean }) {
  return (
    <div className={cn("flex max-w-[46ch] items-start gap-3 rounded-[10px] bg-v-card-2 px-4 py-3 text-left", center && "self-center")}>
      <Icon icon={GiftIcon} size={18} className="mt-px shrink-0 text-v-accent" />
      <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
        <p className="text-v-fg">
          <span className="sr-only">Prize: </span>
          {prize.name}
        </p>
        {prize.description ? <p className="text-v-muted">{prize.description}</p> : null}
      </div>
    </div>
  );
}

function FirstPlace({ teams, prize }: { teams: ResultTeam[]; prize: Prize | null }) {
  return (
    <Reveal y={32} scale={0.97} blur={6} duration={1.4} ease="tween">
      <div className="r-glow overflow-hidden rounded-[14px] bg-v-card">
        {/* The swoosh's faint tail fills the right third of the art; shifting by 17.5% centres the cube, × and X. */}
        <div className="relative mx-auto mt-8 aspect-[1437/400] w-[70%] max-w-[520px] translate-x-[17.5%] tab:mt-12">
          <VenueAscii src="/hackathon/ascii/grok-build-spacex.png" label="Grok Build × SpaceX in ASCII characters" color="#ededed" fit="contain" anchorY={0.5} minRows={12} />
        </div>
        <div className="flex flex-col items-center gap-10 px-5 pt-8 pb-8 tab:px-12 tab:pt-10 tab:pb-12">
          <div className="flex items-center gap-2.5 font-mono text-xs leading-4 tracking-[0.06em] uppercase">
            <GrokBuildMark className="h-3.5 w-auto text-v-fg" />
            <span className="r-shiny">{placeLabel(1)}</span>
            {teams.length > 1 ? <Tied /> : null}
          </div>
          <div className="flex w-full flex-col items-center gap-12">
            {teams.map((team) => (
              <Team key={team.submissionId} team={team} size="lg" center showTrack />
            ))}
          </div>
          {prize ? <PrizeNote prize={prize} center /> : null}
        </div>
      </div>
    </Reveal>
  );
}

function Place({ place, teams }: { place: number; teams: ResultTeam[] }) {
  return (
    <Card className="flex h-full flex-col gap-6 overflow-hidden p-6 tab:p-8">
      <div className="flex items-center gap-2.5">
        <Eyebrow>{placeLabel(place)}</Eyebrow>
        {teams.length > 1 ? <Tied /> : null}
      </div>
      <div className="flex flex-col gap-10">
        {teams.map((team) => (
          <Team key={team.submissionId} team={team} showTrack />
        ))}
      </div>
    </Card>
  );
}

function TrackWinners({ track, winners, prize }: { track: string; winners: ResultTeam[]; prize: Prize | null }) {
  const art = Object.hasOwn(TRACK_ART, track) ? TRACK_ART[track] : null;
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {art ? (
        <div className="relative h-[150px] border-b border-v-line bg-v-bg/40 tab:h-[190px]">
          <VenueAscii src={art.src} label={art.label} color="#ededed" fit="contain" anchorY={0.5} revealSpeed={2.5} frames={art.frames} fps={art.fps} />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col gap-6 p-6 tab:p-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Eyebrow>{track}</Eyebrow>
          {winners.length > 1 ? <Tied /> : null}
        </div>
        {winners.length ? (
          <div className="flex flex-col gap-10">
            {winners.map((team) => (
              <Team key={team.submissionId} team={team} />
            ))}
          </div>
        ) : (
          <p className="text-base leading-6 text-v-muted">No winner in this track.</p>
        )}
        {prize && winners.length ? (
          <div className="mt-auto flex pt-2">
            <PrizeNote prize={prize} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/** The published winners: the overall places from the final, then each track's winner. Shared by the public /results page and the dashboard preview. */
export function ResultsView({ results, prizes = {} }: { results: PublishedResults; prizes?: Prizes }) {
  const places = [...new Set(results.overall.map((entry) => entry.place))].sort((a, b) => a - b);
  const teamsAt = (place: number) => results.overall.filter((entry) => entry.place === place).map((entry) => entry.team);
  const first = teamsAt(1);
  const others = places.filter((place) => place !== 1);

  return (
    <div className="flex flex-col gap-20 tab:gap-28">
      {places.length > 0 ? (
        <section id="overall" aria-label="Overall winners" className="flex scroll-mt-20 flex-col gap-10 tab:gap-14">
          <SectionHeading eyebrow="Overall" title="Best of the day." subtitle="Picked in the final, where the finalists pitched live to every judge." />
          {first.length ? <FirstPlace teams={first} prize={prizeFor(prizes, "Overall winner")} /> : null}
          {others.length ? (
            <div className={cn("grid gap-4", others.length > 1 && "tab:grid-cols-2")}>
              {others.map((place, i) => (
                <Reveal key={place} y={24} blur={4} duration={1.1} delay={(i % 2) * 0.1} ease="tween">
                  <Place place={place} teams={teamsAt(place)} />
                </Reveal>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {places.length > 0 && results.tracks.length > 0 ? <AsciiDivider /> : null}
      {results.tracks.length > 0 ? (
        <section id="tracks" aria-label="Track winners" className="flex scroll-mt-20 flex-col gap-10 tab:gap-14">
          <SectionHeading eyebrow="Track winners" title="The best of every track." subtitle="Decided in the first round, one track at a time." />
          <div className="grid gap-4 tab:grid-cols-2">
            {results.tracks.map(({ track, winners }, i) => (
              <Reveal key={track} y={24} blur={4} duration={1.1} delay={(i % 2) * 0.1} ease="tween">
                <TrackWinners track={track} winners={winners} prize={prizeFor(prizes, track)} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
