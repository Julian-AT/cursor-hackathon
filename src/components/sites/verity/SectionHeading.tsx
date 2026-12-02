import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { RevealLines } from "./RevealLines";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-xs leading-4 tracking-[0.06em] text-v-accent uppercase", className)}>{children}</p>;
}

export interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  /** Muted continuation after the statement, cursor.com style. */
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}

/** cursor.com section heading: a 26px statement followed by a muted continuation, with a small accent eyebrow. */
export function SectionHeading({ eyebrow, title, subtitle, align = "left", className }: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-3", align === "center" ? "items-center text-center" : "items-start", className)}>
      <Reveal y={8} duration={1} ease="tween">
        <Eyebrow>{eyebrow}</Eyebrow>
      </Reveal>
      <RevealLines
        as="h2"
        delay={0.08}
        className="max-w-[30ch] text-[22px] leading-[1.3] tracking-[-0.01em] text-v-fg tab:text-[26px] tab:leading-[1.25] tab:tracking-[-0.0125em]"
      >
        {title}
        {subtitle ? <span className="text-v-muted"> {subtitle}</span> : null}
      </RevealLines>
    </div>
  );
}
