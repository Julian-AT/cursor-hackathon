import { CONTACT_URL } from "./links";
import { RollButton } from "./RollButton";
import { Eyebrow } from "./SectionHeading";
import { type Testimonial, TestimonialsCarousel } from "./TestimonialsCarousel";
import { TestimonialsMetrics } from "./TestimonialsMetrics";

const LOGOS = {
  corebit: { src: "/sites/verity/images/NWrRDRtWrdl8mYzWDXfkm88.png", width: 354, height: 112, alt: "Corebit" },
  aerix: { src: "/sites/verity/images/sK0cesaK2q5KJVksR2JCCWZ0XM.png", width: 318, height: 96, alt: "Aerix" },
  lumen: { src: "/sites/verity/images/Vb7DO5FNobMWjC7LbHg6mQNdGeY.png", width: 532, height: 104, alt: "Lumen Labs" },
  driftwave: { src: "/sites/verity/images/ZGL9Y52GYPU9Bh59YNAhmryzQ.png", width: 478, height: 98, alt: "Driftwave" },
} as const;

const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote: '"Verity replaced 15 hours of weekly manual reporting. It just runs now."',
    name: "Aisha Kamara",
    role: "Ops Lead at Corebit",
    logo: LOGOS.corebit,
  },
  {
    quote: '"Before Verity, coordinating our workflow took longer than the actual work. Not anymore."',
    name: "Daniel Park",
    role: "Founder at Aerix",
    logo: LOGOS.aerix,
  },
  {
    quote: "\"Verity cut our team's workload in half. Tasks that used to take hours now take minutes.\"",
    name: "Sarah Mitchell",
    role: "Product Lead at Lumen Labs",
    logo: LOGOS.lumen,
  },
  {
    quote: '"It feels like having an extra team member on call — without the overhead."',
    name: "Emma Larsson",
    role: "Head of Marketing at Driftwave",
    logo: LOGOS.driftwave,
  },
  {
    quote: '"I stopped dreading Monday mornings. Verity handles the heavy lifting before I even sit down."',
    name: "Tom Eriksson",
    role: "Growth Lead at Corebit",
    logo: LOGOS.corebit,
  },
  {
    quote: '"We set up our onboarding flow in an afternoon. Every new hire is fully set up before day one."',
    name: "Priya Nair",
    role: "People Ops at Aerix",
    logo: LOGOS.aerix,
  },
  {
    quote: "\"I'm not technical at all, but I built three agents in my first week. No code, no help needed.\"",
    name: "Marcus Webb",
    role: "Operations Manager at Lumen Labs",
    logo: LOGOS.lumen,
  },
];

export function Testimonials() {
  return (
    <section data-framer-name="Testimonials" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 overflow-clip tab:gap-16">
        <div className="flex w-full flex-col items-start gap-4 tab:flex-row tab:items-end">
          <div className="flex w-full flex-col items-start gap-3 tab:min-w-0 tab:flex-1">
            <Eyebrow>Real results</Eyebrow>
            <h2 className="max-w-[650px] text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-5xl desk:leading-[1.05]">
              Less busywork, <br />
              <span className="text-v-muted">more breathing room.</span>
            </h2>
          </div>
          <RollButton href={CONTACT_URL} variant="outline" className="flex-none">
            Leave a review
          </RollButton>
        </div>
        <TestimonialsCarousel items={TESTIMONIALS} />
        <TestimonialsMetrics />
      </div>
    </section>
  );
}
