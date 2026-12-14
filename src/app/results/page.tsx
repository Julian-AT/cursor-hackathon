import { ChevronLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/dashboard/AutoRefresh";
import { ResultsView } from "@/components/results/ResultsView";
import { EYEBROW, HEADING } from "@/components/submit/styles";
import { buttonVariants } from "@/components/ui/button-variants";
import { getEventState } from "@/lib/event-state";
import "@/components/sites/verity/verity.css";

export const metadata: Metadata = {
  title: "Results",
  description: "The winners of the Cursor Hackathon Vienna on December 18, 2026.",
  alternates: { canonical: "/results" },
  openGraph: { url: "/results", title: "Results — Cursor Hackathon Vienna" },
};

// Published by an admin during the event; never serve a cached "not yet".
export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const { results } = await getEventState();
  return (
    <div className="dark relative min-h-dvh w-full bg-background font-sans text-foreground">
      {/* A projector left on this page picks up publishing (and unpublishing) by itself. */}
      <AutoRefresh seconds={30} />
      <header className="flex h-14 items-center px-3">
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ChevronLeftIcon data-icon="inline-start" />
          Back
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-10 px-5 pt-[6vh] pb-[10vh]">
        <div className="flex flex-col gap-2">
          <p className={EYEBROW}>Cursor Hackathon Vienna · Results</p>
          <h1 className={HEADING}>{results ? "The winners" : "Results are coming."}</h1>
          <p className="text-base text-muted-foreground">
            {results
              ? "Chosen by the jury in two rounds: a round per track, then a final where the finalists pitched live to every judge."
              : "The jury announces the winners at the closing ceremony on Friday, December 18. Check back then."}
          </p>
        </div>
        {results ? <ResultsView results={results} /> : null}
      </main>
      <div aria-hidden="true" className="v-noise pointer-events-none fixed inset-0 z-10 opacity-5" />
    </div>
  );
}
