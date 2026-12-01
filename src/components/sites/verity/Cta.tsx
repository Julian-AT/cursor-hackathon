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
          <div className="relative h-[240px] tab:h-auto">
            <div className="absolute inset-x-[30%] inset-y-[18%] tab:inset-y-[26%]">
              <VenueAscii src="/hackathon/ascii/cursor-cube.png" label="The Cursor cube in ASCII characters" color="#ededed" fit="contain" anchorY={0.5} />
            </div>
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
