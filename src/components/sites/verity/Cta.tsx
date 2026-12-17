import { CursorButton } from "./CursorButton";
import { LUMA_URL, SUBMIT_PATH } from "./links";
import { VenueAscii } from "./VenueAscii";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";

export function Cta() {
  return (
    <Section>
      <Reveal y={32} scale={0.97} blur={6} duration={1.4} ease="tween">
        <Card className="grid items-center gap-10 overflow-hidden p-8 tab:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] tab:gap-12 tab:p-12">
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
          {/* Grok Build cube × SpaceX X mark (Simple Icons, CC0) at equal height. */}
          <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: 1437 / 400 }}>
            <VenueAscii
              src="/hackathon/ascii/grok-build-spacex.png"
              label="Grok Build × SpaceX in ASCII characters"
              color="#ededed"
              fit="contain"
              anchorY={0.5}
              minRows={12}
            />
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
