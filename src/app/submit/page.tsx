import type { Metadata } from "next";
import "@/components/sites/verity/verity.css";
import { Footer } from "@/components/sites/verity/Footer";
import { LUMA_URL } from "@/components/sites/verity/links";
import { Nav } from "@/components/sites/verity/Nav";
import { RollButton } from "@/components/sites/verity/RollButton";
import { Eyebrow } from "@/components/sites/verity/SectionHeading";

export const metadata: Metadata = {
  title: "Submit your project — Cursor Hackathon Vienna",
};

export default function SubmitPage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-v-bg font-sans text-white">
      <Nav />
      <main className="flex flex-1 flex-col items-center px-6 pt-[140px] pb-24 desk:px-10">
        <div className="flex w-full max-w-[1120px] flex-col items-start gap-8">
          <div className="flex flex-col items-start gap-4">
            <Eyebrow>Submit</Eyebrow>
            <h1 className="max-w-[650px] text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              Submit your project. <br />
              <span className="text-v-muted">Coming soon.</span>
            </h1>
            <p className="max-w-[460px] text-lg leading-[1.4] text-v-muted">
              This is where teams will submit their projects. The submission form isn&apos;t open yet.
            </p>
          </div>
          <div className="v-border flex w-full flex-col items-start gap-6 rounded-2xl bg-v-card p-6 tab:p-8">
            <p className="text-base leading-[1.45] text-v-muted">
              Not registered yet? Request a ticket on Luma first. Teams are locked once the build starts at 12:00 on
              Friday, December 18.
            </p>
            <div className="flex flex-wrap gap-3">
              <RollButton href={LUMA_URL}>Register on Luma</RollButton>
              <RollButton href="/" variant="outline">
                Back to the event
              </RollButton>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
    </div>
  );
}
