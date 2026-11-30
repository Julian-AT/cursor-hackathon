import { Logo } from "./Logo";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";
import { ACCENT } from "./theme";

const OTHER_TOOLS = [
  "Disconnected tools, broken workflows",
  "Manual tasks that eat your day",
  "No visibility into what runs",
  "Generic automation, no flexibility",
  "Built for one user, not teams",
  "Hours wasted on repetitive work",
] as const;

const VERITY = [
  "Everything your team needs in one place",
  "AI handles the repetitive work for you",
  "Full visibility into every workflow",
  "Tailored to your exact process",
  "Built for teams of any size",
  "From task to autopilot in minutes",
] as const;

const ICONS = {
  cross: { d: "M 0 0 L 14 14 M 0 14 L 14 0", x: 5, y: 5, color: "#b0b0b0" },
  check: { d: "M 0 6 L 6 12 L 18 0", x: 3, y: 6, color: ACCENT },
} as const;

function List({ items, icon, textClassName }: { items: readonly string[]; icon: keyof typeof ICONS; textClassName: string }) {
  const { d, x, y, color } = ICONS[icon];
  return (
    <ul className="flex w-full flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="size-4 flex-none" aria-hidden="true">
            <path
              d={d}
              transform={`translate(${x} ${y})`}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className={`text-base leading-[1.45] ${textClassName}`}>{item}</p>
        </li>
      ))}
    </ul>
  );
}

export function Comparison() {
  return (
    <section data-framer-name="Comparison" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 overflow-clip tab:gap-16">
        <div className="flex w-full flex-col items-center gap-3">
          <Eyebrow>Why Verity</Eyebrow>
          <h2 className="w-full max-w-[650px] text-left text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:max-w-[550px] tab:text-center tab:text-[40px] desk:max-w-[650px] desk:text-5xl desk:leading-[1.05]">
            Everything else falls short. <span className="text-v-muted">Here’s why teams choose us.</span>
          </h2>
        </div>
        <div className="v-border flex w-full max-w-[900px] flex-col items-start overflow-hidden rounded-2xl bg-v-card p-3 tab:flex-row">
          <div className="flex w-full flex-col gap-8 overflow-hidden p-6 tab:w-auto tab:min-w-0 tab:flex-1">
            <p className="text-[23px] leading-[1.3] tracking-[-0.02em] text-white desk:text-[28px] desk:leading-[1.3]">
              Other Tools
            </p>
            <List items={OTHER_TOOLS} icon="cross" textClassName="text-v-muted" />
          </div>
          {/* Framer measures the untransformed box; the 128px offset is clipped by the panel, so trigger earlier. */}
          <Reveal
            x={128}
            y={0}
            delay={0.2}
            threshold={0.3}
            className="v-border flex w-full flex-col gap-8 overflow-hidden rounded-xl bg-v-card-2 p-6 tab:w-auto tab:min-w-0 tab:flex-1"
          >
            <Logo size="lg" className="self-start" />
            <List items={VERITY} icon="check" textClassName="text-white" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
