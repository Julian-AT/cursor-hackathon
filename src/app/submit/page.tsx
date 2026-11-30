import type { Metadata } from "next";
import { ArrowLink, Button } from "@/components/hackathon/Button";
import { EVENT, LUMA_URL } from "@/components/hackathon/event";
import { Footer } from "@/components/hackathon/Footer";
import { Header } from "@/components/hackathon/Header";
import { Card, Container } from "@/components/hackathon/Section";

export const metadata: Metadata = {
  title: `Submit your project — ${EVENT.name}`,
};

export default function SubmitPage() {
  return (
    <>
      <Header />
      <main className="flex-1 py-16 tab:py-24">
        <Container className="max-w-[860px]">
          <p className="font-mono text-sm text-c-accent">/submit</p>
          <h1 className="mt-4 text-[40px] leading-[1.05] tracking-[-0.03em] tab:text-[56px]">Submit your project</h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-[1.55]">
            Project submissions for {EVENT.name} will live here.{" "}
            <span className="text-c-sec">This page is a placeholder; the submission form isn&apos;t open yet.</span>
          </p>
          <Card className="mt-10 flex flex-col gap-5 p-6 tab:p-8">
            <p className="font-mono text-sm text-c-sec">status: coming soon</p>
            <p className="text-base leading-6 text-c-sec">
              Not registered yet? Request a ticket on Luma first. Teams are locked once the build starts at 12:00 on{" "}
              {EVENT.dateLong}.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button href={LUMA_URL}>Register on Luma</Button>
              <ArrowLink href="/">Back to the event</ArrowLink>
            </div>
          </Card>
        </Container>
      </main>
      <Footer />
    </>
  );
}
