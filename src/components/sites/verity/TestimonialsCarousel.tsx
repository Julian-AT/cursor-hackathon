"use client";

import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  logo: { src: string; width: number; height: number; alt: string };
}

interface Edges {
  start: boolean;
  end: boolean;
}

const FADE_MS = 300;

function ArrowIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 40 40" className="size-full" aria-hidden="true">
      <path
        d={direction === "prev" ? "M22.5 12.5 15 20l7.5 7.5" : "M17.5 12.5 25 20l-7.5 7.5"}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Native scroll-snap carousel mirroring Framer's Carousel: arrows page through
 * `pages = ceil(content / viewport)` evenly spaced stops and edge fades follow the scroll position.
 */
export function TestimonialsCarousel({ items }: { items: readonly Testimonial[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const pendingTarget = useRef<number | undefined>(undefined);
  const [edges, setEdges] = useState<Edges>({ start: true, end: false });

  const readEdges = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth;
    const pos = list.scrollLeft;
    if (pendingTarget.current !== undefined && Math.abs(pos - pendingTarget.current) < 1) {
      pendingTarget.current = undefined;
    }
    setEdges((prev) => {
      const next = { start: pos <= 1, end: pos >= max - 1 };
      return prev.start === next.start && prev.end === next.end ? prev : next;
    });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    readEdges();
    list.addEventListener("scroll", readEdges, { passive: true });
    const observer = new ResizeObserver(readEdges);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", readEdges);
      observer.disconnect();
    };
  }, [readEdges]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const from = {
      start: Number.parseFloat(list.style.getPropertyValue("--fade-start") || "1"),
      end: Number.parseFloat(list.style.getPropertyValue("--fade-end") || "0"),
    };
    const to = { start: edges.start ? 1 : 0, end: edges.end ? 1 : 0 };
    const t0 = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - t0) / FADE_MS);
      const eased = 1 - (1 - p) ** 3;
      list.style.setProperty("--fade-start", String(from.start + (to.start - from.start) * eased));
      list.style.setProperty("--fade-end", String(from.end + (to.end - from.end) * eased));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [edges]);

  const page = (delta: -1 | 1) => {
    const list = listRef.current;
    if (!list) return;
    const scrollLength = list.scrollWidth - list.clientWidth;
    if (scrollLength <= 0) return;
    let pages = Math.ceil(list.scrollWidth / list.clientWidth);
    if (pages / items.length > 0.65) pages = items.length;
    const pos = pendingTarget.current ?? list.scrollLeft;
    const current = Math.min(pages - 1, Math.max(0, Math.floor(pos / (scrollLength / pages))));
    const target = Math.min(scrollLength, Math.max(0, ((current + delta) * scrollLength) / (pages - 1)));
    pendingTarget.current = target;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: target, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const arrowClass =
    "pointer-events-auto flex size-9 items-center justify-center overflow-hidden rounded-[40px] bg-white/20 transition-[opacity,scale] duration-300 active:scale-90 active:duration-50 tab:size-8 tab:bg-white/10";

  return (
    <section aria-roledescription="carousel" className="relative flex w-full overflow-hidden">
      <ul
        ref={listRef}
        onWheel={() => {
          pendingTarget.current = undefined;
        }}
        style={{ "--fade-start": 1, "--fade-end": 0 } as CSSProperties}
        className="flex w-full snap-x snap-mandatory items-center gap-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] tab:[mask-image:linear-gradient(to_right,rgba(0,0,0,var(--fade-start))_0%,#000_15%,#000_85%,rgba(0,0,0,var(--fade-end))_100%)] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <li
            key={item.name}
            aria-label={`${index + 1} of ${items.length}`}
            className="w-full shrink-0 snap-center snap-always tab:w-[calc((100%-16px)/2)] desk:w-[calc((100%-32px)/3)]"
          >
            <figure
              className={cn(
                "v-border flex h-80 flex-col rounded-2xl p-6",
                index % 2 === 0 ? "bg-v-card" : "bg-v-card-2",
              )}
            >
              <div className="flex h-full flex-col justify-between overflow-hidden">
                <div className="flex flex-col items-start gap-8">
                  <Image
                    src={item.logo.src}
                    alt={item.logo.alt}
                    width={item.logo.width}
                    height={item.logo.height}
                    className="h-6 w-auto object-cover"
                  />
                  <blockquote className="text-lg leading-[1.4] text-white">{item.quote}</blockquote>
                </div>
                <figcaption className="flex flex-col text-sm leading-normal">
                  <span className="text-white">{item.name}</span>
                  <span className="text-v-muted">{item.role}</span>
                </figcaption>
              </div>
            </figure>
          </li>
        ))}
      </ul>
      <fieldset
        aria-label="Carousel pagination controls"
        className="pointer-events-none absolute inset-0 m-0 flex items-center justify-between border-0 p-2 tab:p-5"
      >
        <button
          type="button"
          aria-label="Previous"
          disabled={edges.start}
          onClick={() => page(-1)}
          className={cn(arrowClass, edges.start && "pointer-events-none opacity-0")}
        >
          <ArrowIcon direction="prev" />
        </button>
        <button
          type="button"
          aria-label="Next"
          disabled={edges.end}
          onClick={() => page(1)}
          className={cn(arrowClass, edges.end && "pointer-events-none opacity-0")}
        >
          <ArrowIcon direction="next" />
        </button>
      </fieldset>
    </section>
  );
}
