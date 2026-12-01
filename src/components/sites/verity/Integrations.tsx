import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { CursorButton } from "./CursorButton";
import { MARKETPLACE_URL } from "./links";
import { Reveal } from "./Reveal";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

interface Plugin {
  name: string;
  /** Path under cursor.com/marketplace/. */
  slug: string;
  logo: string;
  /** Black-on-transparent logos are inverted so they read on the dark tile. */
  invert?: boolean;
}

/** Plugins listed on cursor.com/marketplace (logos from its CDN; sources in docs/research/plugins.json). */
const PLUGINS: readonly Plugin[] = [
  { name: "GitHub", slug: "cursor/github", logo: "github" },
  { name: "Slack", slug: "slack", logo: "slack" },
  { name: "Linear", slug: "linear", logo: "linear" },
  { name: "Notion", slug: "notion", logo: "notion" },
  { name: "Figma", slug: "figma", logo: "figma" },
  { name: "Supabase", slug: "supabase", logo: "supabase" },
  { name: "Vercel", slug: "vercel", logo: "vercel" },
  { name: "Stripe", slug: "stripe", logo: "stripe" },
  { name: "Sentry", slug: "sentry", logo: "sentry" },
  { name: "Hugging Face", slug: "huggingface", logo: "huggingface" },
  { name: "Databricks", slug: "databricks", logo: "databricks" },
  { name: "Snowflake", slug: "snowflake/snowflake", logo: "snowflake" },
  { name: "Docker", slug: "docker", logo: "docker" },
  { name: "Playwright", slug: "cursor/playwright", logo: "playwright" },
  { name: "Neon", slug: "neon", logo: "neon" },
  { name: "Pinecone", slug: "pinecone", logo: "pinecone", invert: true },
  { name: "ElevenLabs", slug: "elevenlabs", logo: "elevenlabs", invert: true },
  { name: "Cloudflare", slug: "cloudflare", logo: "cloudflare" },
];

const ROWS = [PLUGINS.slice(0, 9), PLUGINS.slice(9)] as const;

function PluginTile({ plugin, hidden }: { plugin: Plugin; hidden?: boolean }) {
  return (
    <a
      href={`${MARKETPLACE_URL}/${plugin.slug}`}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className="v-border relative flex h-14 shrink-0 items-center gap-3 rounded-[10px] bg-v-card px-4 transition-colors duration-150 hover:bg-v-card-2"
    >
      <span className="flex size-7 items-center justify-center overflow-hidden rounded-[6px] bg-v-card-3">
        <Image
          src={`/hackathon/plugins/${plugin.logo}.png`}
          alt=""
          width={28}
          height={28}
          className={cn("size-7 object-contain grayscale", plugin.invert && "p-1 invert")}
        />
      </span>
      <span className="text-sm leading-5 whitespace-nowrap text-v-fg">{plugin.name}</span>
    </a>
  );
}

/** Endless row: the list is rendered twice and the track slides by one copy. */
function PluginRow({ plugins, reverse }: { plugins: readonly Plugin[]; reverse?: boolean }) {
  return (
    <div className="group flex overflow-hidden">
      <div
        className={cn("v-marquee flex w-max gap-2 pr-2 group-hover:[animation-play-state:paused]", reverse && "[animation-direction:reverse]")}
        style={{ "--marquee-duration": `${plugins.length * 4.5}s` } as CSSProperties}
      >
        {[0, 1].map((copy) =>
          plugins.map((plugin) => <PluginTile key={`${copy}-${plugin.slug}`} plugin={plugin} hidden={copy === 1} />),
        )}
      </div>
    </div>
  );
}

export function Integrations() {
  return (
    <Section id="plugins">
      <div className="flex flex-col gap-6 tab:flex-row tab:items-end tab:justify-between">
        <SectionHeading eyebrow="Cursor plugins" title="Plug your agent into everything." subtitle="Hundreds of plugins and MCP servers, one click each." />
        <Reveal y={12} delay={0.15} duration={1} ease="tween" className="shrink-0">
          <CursorButton href={MARKETPLACE_URL} variant="secondary">
            Browse the Marketplace
          </CursorButton>
        </Reveal>
      </div>
      <Reveal y={16} delay={0.2} duration={1} ease="tween">
        <div className="flex flex-col gap-2 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <PluginRow plugins={ROWS[0]} />
          <PluginRow plugins={ROWS[1]} reverse />
        </div>
      </Reveal>
    </Section>
  );
}
