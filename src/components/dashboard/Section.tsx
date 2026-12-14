import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: ReactNode;
  /** Muted, inline after the title: a count, a status. */
  meta?: ReactNode;
  /** Right-aligned: one action or link. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A plain heading line and its content; no card. */
export function Section({ title, meta, action, className, children }: SectionProps) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-baseline gap-2 text-sm font-medium text-foreground">
          {title}
          {meta ? <span className="font-normal text-muted-foreground tabular-nums">{meta}</span> : null}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
