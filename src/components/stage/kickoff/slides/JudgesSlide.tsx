import Image from "next/image";
import { JUDGES } from "@/components/sites/verity/Judges";
import { Reveal } from "@/components/sites/verity/Reveal";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function JudgesSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Judges" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Judges</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          {JUDGES.length} judges pick the winners. <span className="text-v-muted">Founders, engineers and researchers.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.03} y={16} blur={6} delay={0.3} duration={0.9} className="mt-[5vh] grid grid-cols-4 gap-x-[2vw] gap-y-[2.6vh]">
        {JUDGES.map((judge) => (
          <div key={judge.name} className="flex min-w-0 items-center gap-[0.9vw]">
            <Image
              src={`/hackathon/judges/${judge.photo}.webp`}
              alt=""
              width={200}
              height={200}
              className="size-[min(6.5vh,3.6vw)] shrink-0 rounded-[0.4vw] bg-v-card-3 object-cover grayscale"
            />
            <div className="flex min-w-0 flex-col">
              <p className="kd-body leading-[1.25] text-v-fg">{judge.name}</p>
              <p className="kd-meta line-clamp-1 text-v-muted">{judge.affiliation}</p>
            </div>
          </div>
        ))}
      </Reveal>
    </SlideShell>
  );
}
