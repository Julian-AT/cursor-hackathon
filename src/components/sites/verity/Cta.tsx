import { CursorButton } from "./CursorButton";
import { LUMA_URL, SUBMIT_PATH } from "./links";
import { CubeMark } from "./Logo";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";

export function Cta() {
  return (
    <Section>
      <Reveal y={16} duration={1} ease="tween">
        <Card className="grid min-h-[420px] overflow-hidden tab:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <div className="relative z-[1] flex flex-col justify-center gap-6 p-8 tab:p-12">
            <div className="flex flex-col gap-3">
              <h2 className="text-[28px] leading-[1.15] tracking-[-0.02em] text-v-fg tab:text-[36px]">300 seats. That&apos;s it.</h2>
              <p className="max-w-[40ch] text-base leading-6 text-v-muted">
                When they&apos;re gone, it&apos;s the waitlist. Friday, December 18 at the WU Library &amp; Learning Center.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <CursorButton href={LUMA_URL}>Register now</CursorButton>
              <CursorButton href={SUBMIT_PATH} variant="secondary">
                Submit your project
              </CursorButton>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 px-8 pb-10 tab:gap-6 tab:p-12">
            <CubeMark className="h-6 w-auto shrink-0 text-v-fg tab:h-10" />
            <span aria-hidden="true" className="font-mono text-base text-v-faint">
              ×
            </span>
            {/* SpaceX wordmark (Wikimedia Commons, public domain), drawn as a mask at the cube's height. */}
            <span
              role="img"
              aria-label="SpaceX"
              className="aspect-[8/1] h-6 shrink-0 bg-v-fg [mask-image:url(/hackathon/spacex-wordmark.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] tab:h-10"
            />
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
