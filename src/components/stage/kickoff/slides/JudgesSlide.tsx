import Image from "next/image";
import { JUDGES } from "@/components/sites/verity/Judges";
import { Reveal } from "@/components/sites/verity/Reveal";
import { CountUp } from "../../pitch/effects/CountUp";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function JudgesSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Judges" host={host} background={<GridPattern className="opacity-30" />} className="justify-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <h1 className="stage-title text-v-fg">
          <CountUp value={JUDGES.length} delay={0.3} /> judges pick the winners.{" "}
          <span className="text-v-muted">Founders, engineers and researchers.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.04} y={20} blur={6} delay={0.3} duration={1} className="mt-[5vh] grid grid-cols-4 gap-x-[2vw] gap-y-[2.4vh]">
        {JUDGES.map((judge) => (
          <div key={judge.name} className="flex min-w-0 items-center gap-[1vw]">
            <Image
              src={`/hackathon/judges/${judge.photo}.webp`}
              alt=""
              width={200}
              height={200}
              className="size-[min(8.5vh,4.8vw)] shrink-0 rounded-[0.6vw] bg-v-card-3 object-cover grayscale"
            />
            <div className="flex min-w-0 flex-col">
              <p className="stage-body leading-[1.25] text-balance text-v-fg">{judge.name}</p>
              <p className="stage-meta line-clamp-2 leading-[1.3] text-v-muted">{judge.affiliation}</p>
            </div>
          </div>
        ))}
      </Reveal>
    </SlideShell>
  );
}
