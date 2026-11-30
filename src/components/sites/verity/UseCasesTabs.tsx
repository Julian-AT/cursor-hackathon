"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  USE_CASES,
  UseCaseDashboard,
  UseCaseDescription,
  UseCaseHeader,
  useMediaMatch,
} from "./UseCasesParts";

const TRANSITION_MS = 400;

/** Tablet/desktop list of use cases; clicking an item expands it and crossfades the dashboard (source "Tab - N"). */
export function UseCasesTabs() {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const shown = useMediaMatch("(min-width: 810px)");

  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), TRANSITION_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  const select = (index: number) => {
    if (index === active) return;
    setLeaving(active);
    setActive(index);
  };

  return (
    <div className="v-border flex w-full overflow-hidden rounded-2xl">
      <div className="relative flex flex-[0.4_0_0] flex-col justify-center bg-v-card after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-white/6">
        {USE_CASES.map((item, i) => {
          const open = i === active;
          return (
            <button
              key={item.title}
              type="button"
              aria-expanded={open}
              onClick={() => select(i)}
              className={cn(
                "relative flex w-full cursor-pointer flex-col p-6",
                i < USE_CASES.length - 1 && "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-white/6",
              )}
            >
              <UseCaseHeader item={item} chevron />
              <div
                className={cn(
                  "grid w-full transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.12,0.23,0.17,1)]",
                  open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="pt-1.5">
                    <UseCaseDescription item={item} />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="relative min-h-[400px] flex-[0.6_0_0] self-stretch overflow-hidden">
        {USE_CASES.map((item, i) => (
          <div
            key={item.title}
            aria-hidden={i !== active}
            className={cn(
              "absolute inset-px z-[1] transition-opacity duration-400 ease-[cubic-bezier(0.12,0.23,0.17,1)]",
              i === active ? "opacity-100" : "opacity-0",
            )}
          >
            <UseCaseDashboard
              item={item}
              shader={shown && (i === active || i === leaving)}
              imageClassName="w-[85%]"
              sizes="(min-width: 1200px) 502px, 42vw"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
