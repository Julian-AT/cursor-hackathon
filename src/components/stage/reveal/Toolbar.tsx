"use client";

import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, MaximizeIcon, MinimizeIcon } from "lucide-react";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

interface ToolbarProps {
  index: number;
  count: number;
  onMove: (by: number) => void;
  onJump: (index: number) => void;
  fullscreen: boolean;
  onFullscreen: () => void;
  backHref: string;
  /** Publish control or status, at the right end. */
  end?: ReactNode;
  /** "shown" when the pointer moved recently, "faint" when idle but something needs the operator, "hidden" otherwise. */
  visibility: "shown" | "faint" | "hidden";
  onHoverChange: (hovering: boolean) => void;
}

/** Off the button after a click, so the arrow keys and the clicker drive the deck again. */
function blurAfter(run: () => void) {
  return (event: MouseEvent<HTMLButtonElement>) => {
    run();
    event.currentTarget.blur();
  };
}

/** Floating deck controls: back to Backstage, previous/next, one dot per slide, counter, full screen, publish. */
export function Toolbar({ index, count, onMove, onJump, fullscreen, onFullscreen, backHref, end, visibility, onHoverChange }: ToolbarProps) {
  return (
    <nav
      aria-label="Reveal"
      onPointerEnter={() => onHoverChange(true)}
      onPointerLeave={() => onHoverChange(false)}
      className={cn(
        "fixed bottom-3 left-1/2 z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-2xl border border-v-line bg-v-card/85 p-1.5 text-sm text-v-fg/80 shadow-2xl backdrop-blur-lg transition-[opacity,translate] duration-300 focus-within:translate-y-0 focus-within:opacity-100 tab:bottom-[3vh]",
        visibility === "shown" && "opacity-100",
        visibility === "faint" && "opacity-40 hover:opacity-100",
        visibility === "hidden" && "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <Link href={backHref} className={buttonVariants({ variant: "ghost", size: "sm" })}>
        <ArrowLeftIcon data-icon="inline-start" />
        <span className="hidden tab:inline">Backstage</span>
      </Link>
      <span className="mx-0.5 h-5 w-px bg-v-line" />
      <Button variant="ghost" size="icon-sm" aria-label="Previous slide" disabled={index === 0} onClick={blurAfter(() => onMove(-1))}>
        <ChevronLeftIcon />
      </Button>
      <span className="hidden items-center gap-1.5 px-1 tab:flex">
        {Array.from({ length: count }, (_, dot) => (
          <button
            // Dots are positions, not items.
            key={dot}
            type="button"
            aria-label={`Slide ${dot + 1}`}
            aria-current={dot === index ? "step" : undefined}
            onClick={blurAfter(() => onJump(dot))}
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring",
              dot === index ? "w-5 bg-v-fg" : dot < index ? "w-1.5 bg-v-fg/55 hover:bg-v-fg" : "w-1.5 bg-v-fg/20 hover:bg-v-fg/60",
            )}
          />
        ))}
      </span>
      <span className="min-w-12 px-1 text-center num">
        {index + 1}/{count}
      </span>
      <Button variant="ghost" size="icon-sm" aria-label="Next slide" disabled={index === count - 1} onClick={blurAfter(() => onMove(1))}>
        <ChevronRightIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={fullscreen ? "Exit full screen" : "Full screen"} onClick={blurAfter(onFullscreen)}>
        {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
      </Button>
      {end ? (
        <>
          <span className="mx-0.5 h-5 w-px bg-v-line" />
          <span className="flex min-w-0 items-center gap-2 pr-1">{end}</span>
        </>
      ) : null}
    </nav>
  );
}
