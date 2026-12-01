import { CursorButton } from "./CursorButton";
import { LUMA_URL, SUBMIT_PATH } from "./links";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";
import { VenueAscii } from "./VenueAscii";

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
          <div className="flex items-center justify-center gap-5 px-8 pb-10 tab:gap-7 tab:p-12">
            <div className="relative size-24 shrink-0 tab:size-32">
              <VenueAscii src="/hackathon/ascii/cursor-cube.png" label="The Cursor cube in ASCII characters" color="#ededed" fit="contain" anchorY={0.5} />
            </div>
            <span aria-hidden="true" className="font-mono text-lg text-v-faint">
              ×
            </span>
            {/* SpaceX wordmark (Wikimedia Commons, public domain), drawn as a mask so it takes the text colour. */}
            <span
              role="img"
              aria-label="SpaceX"
              className="h-4 w-32 shrink-0 bg-v-fg [mask-image:url(/hackathon/spacex-wordmark.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] tab:h-5 tab:w-40"
            />
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
