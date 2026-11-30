import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="h-1.5 w-3 rounded-full bg-v-accent" />
      <p className="text-xs leading-3 font-medium tracking-[0.06em] text-v-accent uppercase">{children}</p>
    </div>
  );
}

export interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  /** Second line, rendered in the muted grey. */
  subtitle: string;
  align?: "left" | "center";
  className?: string;
  titleClassName?: string;
  /** Some source sections render their heading statically. */
  reveal?: boolean;
}

/** Accent eyebrow pill over a two-tone h2 (white line + grey line), as used by every content section. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
  titleClassName,
  reveal = true,
}: SectionHeadingProps) {
  const eyebrowEl = <Eyebrow>{eyebrow}</Eyebrow>;
  const heading = (
    <h2
      className={cn(
        "max-w-[600px] text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]",
        titleClassName,
      )}
    >
      {title}
      <br />
      <span className="text-v-muted">{subtitle}</span>
    </h2>
  );

  return (
    <div className={cn("flex flex-col gap-4", align === "center" ? "items-center text-center" : "items-start", className)}>
      {reveal ? (
        <Reveal y={12} delay={0.2}>
          {eyebrowEl}
        </Reveal>
      ) : (
        eyebrowEl
      )}
      {reveal ? (
        <Reveal y={24} delay={0.1} duration={1.5} ease="tween">
          {heading}
        </Reveal>
      ) : (
        heading
      )}
    </div>
  );
}
