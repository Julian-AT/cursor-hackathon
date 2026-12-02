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
  /** Monochrome glyph used as a mask, so it takes the text colour. */
  logo: string;
}

/** Plugins listed on cursor.com/marketplace. Glyphs: Simple Icons (CC0), Slack/Playwright/Pinecone cut from the Marketplace logos. */
const PLUGINS: readonly Plugin[] = [
  { name: "GitHub", slug: "cursor/github", logo: "github.svg" },
  { name: "Slack", slug: "slack", logo: "slack.webp" },
  { name: "Linear", slug: "linear", logo: "linear.svg" },
  { name: "Notion", slug: "notion", logo: "notion.svg" },
  { name: "Figma", slug: "figma", logo: "figma.svg" },
  { name: "Supabase", slug: "supabase", logo: "supabase.svg" },
  { name: "Vercel", slug: "vercel", logo: "vercel.svg" },
  { name: "Stripe", slug: "stripe", logo: "stripe.svg" },
  { name: "Sentry", slug: "sentry", logo: "sentry.svg" },
  { name: "Hugging Face", slug: "huggingface", logo: "huggingface.svg" },
  { name: "Databricks", slug: "databricks", logo: "databricks.svg" },
  { name: "Snowflake", slug: "snowflake/snowflake", logo: "snowflake.svg" },
  { name: "Docker", slug: "docker", logo: "docker.svg" },
  { name: "Playwright", slug: "cursor/playwright", logo: "playwright.webp" },
  { name: "Neon", slug: "neon", logo: "neon.svg" },
  { name: "Pinecone", slug: "pinecone", logo: "pinecone.webp" },
  { name: "ElevenLabs", slug: "elevenlabs", logo: "elevenlabs.svg" },
  { name: "Cloudflare", slug: "cloudflare", logo: "cloudflare.svg" },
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
      className="group/tile v-border relative flex h-14 shrink-0 items-center gap-3 rounded-[10px] bg-v-card px-4 transition-colors duration-150 hover:bg-v-card-2"
    >
      <span
        aria-hidden="true"
        className="size-5 shrink-0 bg-v-muted transition-colors duration-150 [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] group-hover/tile:bg-v-fg"
        style={{ maskImage: `url(/hackathon/plugins/${plugin.logo})` }}
      />
      <span className="text-sm leading-5 whitespace-nowrap text-v-fg">{plugin.name}</span>
    </a>
  );
}

/** List repeats per half: one pass of nine tiles is ~1050px, narrower than the 1300px container, which left a gap before the loop wrapped. */
const REPEATS_PER_HALF = 2;

/** Endless row: two identical halves, each wider than the container, and the track slides by exactly one half. */
function PluginRow({ plugins, reverse }: { plugins: readonly Plugin[]; reverse?: boolean }) {
  const copies = Array.from({ length: REPEATS_PER_HALF * 2 }, (_, copy) => copy);
  return (
    <div className="flex overflow-hidden">
      <div
        className={cn("v-marquee flex w-max gap-2 pr-2", reverse && "[animation-direction:reverse]")}
        style={{ "--marquee-duration": `${plugins.length * REPEATS_PER_HALF * 4.5}s` } as CSSProperties}
      >
        {copies.map((copy) =>
          plugins.map((plugin) => <PluginTile key={`${copy}-${plugin.slug}`} plugin={plugin} hidden={copy > 0} />),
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
      <Reveal y={32} scale={0.97} blur={6} duration={1.4} delay={0.2} ease="tween">
        <div className="flex flex-col gap-2 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <PluginRow plugins={ROWS[0]} />
          <PluginRow plugins={ROWS[1]} reverse />
        </div>
      </Reveal>
    </Section>
  );
}
