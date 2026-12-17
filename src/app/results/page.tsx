import type { Metadata } from "next";
import { cache } from "react";
import { AutoRefresh } from "@/components/dashboard/AutoRefresh";
import { ResultsHero } from "@/components/results/ResultsHero";
import { ResultsView } from "@/components/results/ResultsView";
import { Footer } from "@/components/sites/verity/Footer";
import { Nav } from "@/components/sites/verity/Nav";
import { SmoothScroll } from "@/components/sites/verity/SmoothScroll";
import { getEventState } from "@/lib/event-state";
import { OG_IMAGE, OG_IMAGE_ALT, OG_IMAGE_STATIC, SITE_NAME } from "@/lib/site";
import "@/components/sites/verity/verity.css";

// Published by an admin during the event; never serve a cached "not yet".
export const dynamic = "force-dynamic";

const eventState = cache(getEventState);
const PENDING = "The winners of the Grok Build Hackathon Vienna on December 18, 2026.";

export async function generateMetadata(): Promise<Metadata> {
  const { results } = await eventState();
  const first = results?.overall.filter((entry) => entry.place === 1).map((entry) => entry.team.name) ?? [];
  const description = first.length
    ? `${new Intl.ListFormat("en", { type: "conjunction" }).format(first)} won the Grok Build Hackathon Vienna on December 18, 2026. Every winner, with their team and code.`
    : PENDING;
  const title = results ? `The winners — ${SITE_NAME}` : `Results — ${SITE_NAME}`;
  // A page's openGraph and twitter replace the layout's whole objects, so the shared image is repeated here.
  return {
    title: "Results",
    description,
    alternates: { canonical: "/results" },
    openGraph: { type: "website", siteName: SITE_NAME, url: "/results", title, description, images: [{ ...OG_IMAGE, alt: OG_IMAGE_ALT }] },
    twitter: { card: "summary_large_image", title, description, images: [{ ...OG_IMAGE_STATIC, alt: OG_IMAGE_ALT }] },
  };
}

export default async function ResultsPage() {
  const { results, prizes } = await eventState();
  return (
    <SmoothScroll>
      <div className="dark relative min-h-screen w-full overflow-x-clip bg-v-bg font-sans text-v-fg">
        {/* A projector left on this page picks up publishing (and unpublishing) by itself. */}
        <AutoRefresh seconds={30} />
        <Nav />
        <main>
          <ResultsHero results={results} />
          {results ? (
            <div className="px-5 pt-8 pb-24 tab:pt-12 tab:pb-36">
              <div className="mx-auto w-full max-w-[1300px]">
                <ResultsView results={results} prizes={prizes} />
              </div>
            </div>
          ) : null}
        </main>
        <Footer />
        <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
      </div>
    </SmoothScroll>
  );
}
