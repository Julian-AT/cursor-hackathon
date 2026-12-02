import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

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
    <Reveal
      y={14}
      blur={6}
      delay={0.05}
      duration={1.1}
      ease="tween"
      stagger={0.1}
      className={cn("flex flex-col gap-3", align === "center" ? "items-center text-center" : "items-start", className)}
    >
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="max-w-[30ch] text-[22px] leading-[1.3] tracking-[-0.01em] text-v-fg tab:text-[26px] tab:leading-[1.25] tab:tracking-[-0.0125em]">
        {title}
        {subtitle ? <span className="text-v-muted"> {subtitle}</span> : null}
      </h2>
    </Reveal>
  );
}
