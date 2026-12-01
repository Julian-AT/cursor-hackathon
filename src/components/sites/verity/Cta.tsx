import { CursorButton } from "./CursorButton";
import { LUMA_URL, SUBMIT_PATH } from "./links";
import { VenueAscii } from "./VenueAscii";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";

export function Cta() {
  return (
    <Section>
      <Reveal y={16} duration={1} ease="tween">
        <Card className="grid items-center gap-10 overflow-hidden p-8 tab:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] tab:gap-12 tab:p-12">
          <div className="flex flex-col gap-6">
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
          {/* Cursor cube × SpaceXAI mark (Wikimedia Commons, public domain) at identical heights. */}
          <div className="relative w-full" style={{ aspectRatio: 1725 / 400 }}>
            <VenueAscii
              src="/hackathon/ascii/cursor-spacexai.png"
              label="Cursor × SpaceXAI in ASCII characters"
              color="#ededed"
              fit="contain"
              anchorY={0.5}
              minRows={12}
              uniformTone={0.78}
            />
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
