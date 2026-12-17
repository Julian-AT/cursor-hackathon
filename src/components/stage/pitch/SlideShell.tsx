import type { ReactNode } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { cn } from "@/lib/utils";

export interface SlideShellProps {
  /** Shown top left, after the event name. */
  title: string;
  /** Shown top right. */
  host: string;
  /** Behind the content, full bleed. */
  background?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** One full-screen slide: event and slide title top left, the site top right, content inside a 5% safe area. */
export function SlideShell({ title, host, background, footer, className, children }: SlideShellProps) {
  return (
    <section className="pd-enter absolute inset-0 overflow-hidden bg-v-bg">
      {background}
      <div className="relative flex size-full flex-col px-[5vw] py-[5vh]">
        <header className="stage-meta flex items-center justify-between gap-6 text-v-muted">
          <p className="flex min-w-0 items-center gap-[0.6em]">
            <GrokBuildMark className="h-[1.25em] w-auto shrink-0 text-v-fg" />
            <span className="truncate">
              <span className="text-v-fg">Grok Build Hackathon Vienna</span>
              <span aria-hidden="true" className="mx-[0.5em] text-v-faint">
                /
              </span>
              {title}
            </span>
          </p>
          <p className="shrink-0">{host}</p>
        </header>
        <div className={cn("relative flex min-h-0 flex-1 flex-col", className)}>{children}</div>
        {footer ? <footer className="relative pb-12">{footer}</footer> : null}
      </div>
    </section>
  );
}
