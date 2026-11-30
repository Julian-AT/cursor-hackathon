import "./verity.css";
import { Benefits } from "./Benefits";
import { Comparison } from "./Comparison";
import { Cta } from "./Cta";
import { Faq } from "./Faq";
import { Features } from "./Features";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Integrations } from "./Integrations";
import { Nav } from "./Nav";
import { Pricing } from "./Pricing";
import { SmoothScroll } from "./SmoothScroll";
import { Stats } from "./Stats";
import { Testimonials } from "./Testimonials";
import { UseCases } from "./UseCases";

export function VerityPage() {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-v-bg font-sans text-white">
      <SmoothScroll />
      <Nav />
      <main>
        <Hero />
        <Stats />
        <Features />
        <UseCases />
        <HowItWorks />
        <Benefits />
        <Comparison />
        <Testimonials />
        <Integrations />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 z-10 opacity-5" />
    </div>
  );
}
