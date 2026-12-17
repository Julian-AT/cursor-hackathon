import "./verity.css";
import { AsciiDivider } from "./AsciiDivider";
import { Benefits } from "./Benefits";
import { Cta } from "./Cta";
import { Faq } from "./Faq";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Integrations } from "./Integrations";
import { Judges } from "./Judges";
import { Nav } from "./Nav";
import { Partners } from "./Partners";
import { SmoothScroll } from "./SmoothScroll";
import { Tracks } from "./Tracks";

export function VerityPage() {
  return (
    <SmoothScroll>
      <div className="relative min-h-screen w-full overflow-x-clip bg-v-bg font-sans text-v-fg">
        <Nav />
        <main>
          <Hero />
          <Partners />
          <Tracks />
          <AsciiDivider />
          <HowItWorks />
          <AsciiDivider />
          <Benefits />
          <AsciiDivider />
          <Judges />
          <AsciiDivider />
          <Integrations />
          <AsciiDivider />
          <Faq />
          <Cta />
        </main>
        <Footer />
        <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
      </div>
    </SmoothScroll>
  );
}
