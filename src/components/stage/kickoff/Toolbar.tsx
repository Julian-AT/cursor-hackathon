"use client";

import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon, ShrinkIcon, XIcon } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function Tip({ label, keys, children }: { label: string; keys?: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent className="dark" sideOffset={10}>
        {label}
        {keys ? <Kbd>{keys}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

export interface ToolbarProps {
  index: number;
  total: number;
  /** Shown while hidden is false or the pointer is over the bar. */
  hidden: boolean;
  onPrev: () => void;
  onNext: () => void;
  fullscreen: boolean;
  onFullscreen: () => void;
  exitHref: string;
}

/** The floating control bar: progress, previous/next, fullscreen, back to Backstage. Fades out with the idle cursor. */
export function Toolbar({ index, total, hidden, onPrev, onNext, fullscreen, onFullscreen, exitHref }: ToolbarProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-[2vh] z-20 flex justify-center px-3 transition-[opacity,translate] duration-500 hover:translate-y-0 hover:opacity-100 has-focus-visible:translate-y-0 has-focus-visible:opacity-100",
        hidden && "translate-y-3 opacity-0",
      )}
    >
      {/* A clicked button would keep focus and catch the next Space press meant for the deck; keyboard focus stays. A click on the bar never advances the deck. */}
      <div
        onClick={(event) => event.stopPropagation()}
        onMouseUp={() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }}
        className="dark flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-v-line-strong bg-v-card/85 p-1.5 text-foreground shadow-2xl shadow-black/50 backdrop-blur-xl [scrollbar-width:none]"
      >
        <div className="flex items-center gap-2 pr-1 pl-2">
          <GrokBuildMark className="h-4 w-auto shrink-0" />
          <span className="stage-meta whitespace-nowrap">
            <span className="num">{index + 1}</span>
            <span className="text-muted-foreground"> / </span>
            <span className="num">{total}</span>
          </span>
          <span aria-hidden="true" className="hidden h-1 w-20 overflow-hidden rounded-full bg-v-line-strong tab:block">
            <span className="block h-full origin-left rounded-full bg-v-fg transition-transform duration-500" style={{ transform: `scaleX(${(index + 1) / total})` }} />
          </span>
        </div>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Tip label="Previous" keys="←">
          <Button variant="ghost" size="icon" aria-label="Previous slide" disabled={index === 0} onClick={onPrev}>
            <ChevronLeftIcon />
          </Button>
        </Tip>
        <Tip label="Next" keys="→">
          <Button variant="ghost" size="icon" aria-label="Next slide" disabled={index === total - 1} onClick={onNext}>
            <ChevronRightIcon />
          </Button>
        </Tip>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Tip label={fullscreen ? "Exit fullscreen" : "Fullscreen"} keys="F">
          <Button variant="ghost" size="icon" aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={onFullscreen}>
            {fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
          </Button>
        </Tip>
        <Tip label="Back to Backstage">
          <Link href={exitHref} aria-label="Back to Backstage" className={buttonVariants({ variant: "ghost", size: "icon" })}>
            <XIcon />
          </Link>
        </Tip>
      </div>
    </div>
  );
}
