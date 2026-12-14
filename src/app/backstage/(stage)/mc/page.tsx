import type { Metadata } from "next";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { submittedTeams } from "@/lib/judging/queries";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "MC sheet" };

/** The finalists in pitch order for the MC, printable on one page. */
export default async function McSheetPage() {
  await requireStaff({ results: ["publish"] });
  const [state, teams] = await Promise.all([getEventState(), submittedTeams()]);
  const byId = new Map(teams.map((team) => [team.id, team]));
  const finalists = state.finalists.map((id) => byId.get(id)).filter((team) => team !== undefined);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10 print:max-w-none print:px-0 print:py-0">
      <header className="flex items-baseline justify-between gap-4 border-b border-v-line pb-3 print:border-black">
        <h1 className="text-xl">Final · pitch order</h1>
        <span className="text-sm text-muted-foreground print:text-black">Cursor Hackathon Vienna · {finalists.length} finalists</span>
      </header>
      {finalists.length === 0 ? (
        <p className="text-sm text-muted-foreground">No finalists yet.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-v-line print:divide-black">
          {finalists.map((team, index) => (
            <li key={team.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-4 break-inside-avoid">
              <span className="row-span-3 text-2xl tabular-nums">{index + 1}</span>
              <p className="text-lg">
                {team.name ?? "Untitled"} <span className="text-sm text-muted-foreground print:text-black">· {trackShort(team.track)}</span>
              </p>
              {team.pitch ? <p className="text-[15px]">{team.pitch}</p> : null}
              <p className="text-sm text-muted-foreground print:text-black">{[team.submitterLogin, ...team.teammates].map((login) => `@${login}`).join(", ")}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
