"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface IntegrationLogo {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Source tile variant: 1 = #111113, 2 = #141416. */
  tone: 1 | 2;
}

/** Framer ticker velocity, in px per second. */
const VELOCITY = 24;
const GAP = 8;

/** Endless marquee row: two copies of the tiles slide by one copy's width, then loop. */
export function IntegrationsTicker({ logos, reverse = false }: { logos: readonly IntegrationLogo[]; reverse?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const set = setRef.current;
    if (!track || !set || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const distance = set.offsetWidth + GAP;
    const animation = track.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${-distance}px)` }],
      { duration: (distance / VELOCITY) * 1000, iterations: Infinity, direction: reverse ? "reverse" : "normal" },
    );
    return () => animation.cancel();
  }, [reverse]);

  return (
    <div className="flex w-full overflow-clip rounded-[10px]">
      <div ref={trackRef} className="flex flex-none gap-2 will-change-transform">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            ref={copy === 0 ? setRef : undefined}
            aria-hidden={copy === 1 || undefined}
            className="flex flex-none items-center gap-2"
          >
            {logos.map((logo, index) => (
              <li
                key={`${logo.src}-${index}`}
                className={cn(
                  "v-border flex h-[84px] w-28 items-center justify-center rounded-[10px]",
                  logo.tone === 1 ? "bg-v-card" : "bg-v-card-2",
                )}
              >
                <Image
                  src={logo.src}
                  alt={copy === 0 ? logo.alt : ""}
                  width={logo.width}
                  height={logo.height}
                  className="size-10 object-contain"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
