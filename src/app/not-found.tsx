import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/sites/verity/Footer";
import { HERO_PILL, HERO_PILL_PRIMARY } from "@/components/sites/verity/Hero";
import { HeroBackground } from "@/components/sites/verity/HeroBackground";
import { HeroBirds } from "@/components/sites/verity/HeroBirds";
import { Nav } from "@/components/sites/verity/Nav";
import { Reveal } from "@/components/sites/verity/Reveal";
import { Eyebrow } from "@/components/sites/verity/SectionHeading";
import { cn } from "@/lib/utils";
import "@/components/sites/verity/verity.css";

export const metadata: Metadata = { title: "Page not found" };

/** Every unknown URL: the homepage hero's campus and birds, a short message and the way home. */
export default function NotFound() {
  return (
    <div className="dark relative min-h-screen w-full overflow-x-clip bg-v-bg font-sans text-v-fg">
      <Nav />
      <main>
        <section className="relative h-svh min-h-[560px] overflow-hidden [--banner-h:40%] tab:[--banner-h:min(calc(100vw*899/2000),100%)]">
          <div className="absolute inset-0">
            <HeroBackground />
          </div>
          <div className="pointer-events-none absolute inset-0 z-[1]">
            <HeroBirds />
          </div>
          <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-4 pb-[16svh] tab:pb-[22svh]">
            <Reveal onMount y={12} delay={0.2} className="flex w-full max-w-[420px] flex-col items-center text-center">
              <Eyebrow>Error 404</Eyebrow>
              <h1 className="mt-3 text-[28px] leading-[1.15] tracking-[-0.02em] text-v-fg tab:text-[36px]">Page not found</h1>
              <p className="mt-4 max-w-[340px] text-base leading-6 tracking-[0.08px] text-balance text-white/60">
                This page doesn&apos;t exist or has moved. The hackathon is one click away.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/" className={cn(HERO_PILL, HERO_PILL_PRIMARY)}>
                  Back to the homepage
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
      <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
    </div>
  );
}
