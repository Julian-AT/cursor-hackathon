import type { Metadata } from "next";
import "@/components/sites/verity/verity.css";
import { CursorButton } from "@/components/sites/verity/CursorButton";
import { Footer } from "@/components/sites/verity/Footer";
import { LUMA_URL } from "@/components/sites/verity/links";
import { Nav } from "@/components/sites/verity/Nav";
import { SmoothScroll } from "@/components/sites/verity/SmoothScroll";
import { Card, Section } from "@/components/sites/verity/Section";
import { Eyebrow } from "@/components/sites/verity/SectionHeading";

export const metadata: Metadata = {
  title: "Submit your project",
  description: "Project submission for the Cursor Hackathon Vienna on December 18, 2026. Submissions open on event day.",
  alternates: { canonical: "/submit" },
  openGraph: { url: "/submit", title: "Submit your project — Cursor Hackathon Vienna" },
};

export default function SubmitPage() {
  return (
    <SmoothScroll>
      <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-v-bg font-sans text-v-fg">
        <Nav />
        <main className="flex-1 pt-[52px]">
          <Section>
            <div className="flex flex-col items-start gap-3">
              <Eyebrow>Submit</Eyebrow>
              <h1 className="text-[28px] leading-[1.2] tracking-[-0.02em] tab:text-[36px]">
                Submit your project. <span className="text-v-muted">Coming soon.</span>
              </h1>
              <p className="max-w-[52ch] text-base leading-6 text-v-muted">
                This is where teams will submit their projects. The submission form isn&apos;t open yet.
              </p>
            </div>
            <Card className="flex flex-col items-start gap-6 p-6 tab:p-8">
              <p className="max-w-[60ch] text-sm leading-[1.6] text-v-muted">
                Not registered yet? Request a ticket on Luma first. Teams are locked once the build starts at 12:00 on Friday,
                December 18.
              </p>
              <div className="flex flex-wrap gap-2">
                <CursorButton href={LUMA_URL}>Register on Luma</CursorButton>
                <CursorButton href="/" variant="secondary">
                  Back to the event
                </CursorButton>
              </div>
            </Card>
          </Section>
        </main>
        <Footer />
        <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
      </div>
    </SmoothScroll>
  );
}
