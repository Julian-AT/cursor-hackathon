import { ArrowLeftIcon, ListOrderedIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { requireStaff } from "@/lib/access";
import { PRIZE_SLOTS, prizeFor } from "@/lib/event-settings";
import { getEventState } from "@/lib/event-state";
import { submittedTeams } from "@/lib/judging/queries";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "MC sheet" };

const FINAL_TAB = "/backstage/admin/judging?tab=final";

/** The finalists in pitch order for the MC, printable on one page. */
export default async function McSheetPage() {
  await requireStaff({ results: ["publish"] });
  const [state, teams] = await Promise.all([getEventState(), submittedTeams()]);
  const byId = new Map(teams.map((team) => [team.id, team]));
  const finalists = state.finalists.map((id) => byId.get(id)).filter((team) => team !== undefined);
  const prizes = PRIZE_SLOTS.flatMap((slot) => {
    const prize = prizeFor(state.prizes, slot);
    return prize ? [{ slot, prize }] : [];
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-5 py-6 tab:px-8 tab:py-10 print:min-h-0 print:max-w-none print:px-0 print:py-0">
      <Link href={FINAL_TAB} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 self-start text-muted-foreground print:hidden" })}>
        <ArrowLeftIcon data-icon="inline-start" />
        Backstage
      </Link>

      <header className="flex flex-col gap-1 border-b border-v-line pb-4 tab:flex-row tab:items-end tab:justify-between tab:gap-6 print:flex-row print:items-end print:justify-between print:border-black">
        <div className="flex flex-col gap-1">
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase print:text-black">Grok Build Hackathon Vienna</p>
          <h1 className="text-2xl tracking-[-0.01em] tab:text-3xl">Final pitch order</h1>
        </div>
        <p className="text-sm whitespace-nowrap text-muted-foreground print:text-black">
          <span className="num">{finalists.length}</span> {finalists.length === 1 ? "finalist" : "finalists"}
        </p>
      </header>

      {finalists.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <ListOrderedIcon className="size-5" />
          </span>
          <div className="flex max-w-xs flex-col gap-1">
            <h2 className="text-base font-medium">No finalists yet</h2>
            <p className="text-sm text-balance text-muted-foreground">Pick them in Judging under Final. They show up here in pitch order.</p>
          </div>
          <Link href={FINAL_TAB} className={buttonVariants({ variant: "outline", size: "sm", className: "print:hidden" })}>
            Pick finalists
          </Link>
        </div>
      ) : (
        <ol className="flex flex-col divide-y divide-v-line print:divide-black">
          {finalists.map((team, index) => {
            const prize = prizeFor(state.prizes, team.track);
            return (
              <li key={team.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-4 break-inside-avoid tab:grid-cols-[2.5rem_minmax(0,1fr)]">
                <span className="row-span-3 text-2xl text-muted-foreground num print:text-black">{index + 1}</span>
                <p className="text-lg">
                  {team.name ?? "Untitled"}{" "}
                  <span className="text-sm text-muted-foreground print:text-black">
                    · {trackShort(team.track)}
                    {prize ? ` · ${prize.name}` : null}
                  </span>
                </p>
                {team.pitch ? <p className="text-[15px] text-pretty">{team.pitch}</p> : null}
                <p className="text-sm break-words text-muted-foreground print:text-black">{[team.submitterLogin, ...team.teammates].map((login) => `@${login}`).join(", ")}</p>
              </li>
            );
          })}
        </ol>
      )}

      {prizes.length > 0 ? (
        <section aria-labelledby="prizes-heading" className="flex flex-col gap-3 border-t border-v-line pt-4 break-inside-avoid print:border-black">
          <h2 id="prizes-heading" className="text-xs tracking-[0.16em] text-muted-foreground uppercase print:text-black">
            Prizes
          </h2>
          <dl className="grid gap-x-6 gap-y-3 tab:grid-cols-[12rem_minmax(0,1fr)] print:grid-cols-[12rem_minmax(0,1fr)]">
            {prizes.map(({ slot, prize }) => (
              <Fragment key={slot}>
                <dt className="text-sm text-muted-foreground print:text-black">{slot}</dt>
                <dd className="-mt-2 flex flex-col gap-0.5 tab:mt-0 print:mt-0">
                  <span>{prize.name}</span>
                  {prize.description ? <span className="text-sm text-pretty text-muted-foreground print:text-black">{prize.description}</span> : null}
                </dd>
              </Fragment>
            ))}
          </dl>
        </section>
      ) : null}
    </main>
  );
}
