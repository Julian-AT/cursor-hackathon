"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { type UseCase, USE_CASES, UseCaseDashboard, UseCaseDescription, UseCaseHeader, useMediaMatch } from "./UseCasesParts";

const COUNT = USE_CASES.length;
const GAP = 16;
const TRANSITION = "transform 0.4s cubic-bezier(0.12, 0.23, 0.17, 1)";
const SWIPE_DISTANCE = 40;
/** Slides are rendered three times so neighbours always peek and the loop can wrap seamlessly. */
const SLIDES = [...USE_CASES, ...USE_CASES, ...USE_CASES];

const mod = (n: number) => ((n % COUNT) + COUNT) % COUNT;

function SlideCard({ item, index, shader }: { item: UseCase; index: number; shader: boolean }) {
  return (
    <div className="v-border flex w-full flex-col overflow-hidden rounded-2xl">
      <div className="relative h-60 w-full overflow-hidden">
        <div className="absolute top-px right-0 bottom-px left-px z-[1]">
          <UseCaseDashboard
            item={item}
            shader={shader}
            imageClassName={index === 0 ? "w-[95%]" : "w-[85%]"}
            sizes="(max-width: 809px) 90vw, 1px"
          />
        </div>
      </div>
      <div className="relative flex flex-col bg-v-card p-6 after:absolute after:inset-x-0 after:top-0 after:h-px after:bg-white/6">
        <UseCaseHeader item={item} chevron={false} />
        <div className="pt-1.5">
          <UseCaseDescription item={item} />
        </div>
      </div>
    </div>
  );
}

/** Mobile carousel of use-case cards (source Framer "Slideshow": drag, dots, infinite, 0.4s tween). */
export function UseCasesSlideshow() {
  const [position, setPosition] = useState(COUNT);
  const [animate, setAnimate] = useState(true);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const dragStart = useRef<{ x: number; y: number; id: number; dragging: boolean } | null>(null);
  const shown = useMediaMatch("(max-width: 809px)");

  const goTo = (next: number) => {
    setLeaving(position);
    setAnimate(true);
    setPosition(next);
  };

  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  const onTransitionEnd = () => {
    setLeaving(null);
    if (position >= COUNT && position < COUNT * 2) return;
    setAnimate(false);
    setPosition(COUNT + mod(position));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStart.current = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    if (!start.dragging) {
      if (Math.abs(dx) < 4) return;
      if (Math.abs(e.clientY - start.y) > Math.abs(dx)) {
        dragStart.current = null;
        return;
      }
      start.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDrag(dx);
  };

  const onPointerUp = () => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start?.dragging) return;
    const step = Math.abs(drag) > SWIPE_DISTANCE ? -Math.sign(drag) : 0;
    setDrag(0);
    if (step) goTo(position + step);
  };

  const active = mod(position);

  return (
    <div className="relative flex w-full flex-col items-center tab:hidden">
      <div
        className="relative h-[480px] w-full touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="flex w-full items-start"
          style={{
            gap: GAP,
            transform: `translateX(calc(${-position} * (100% + ${GAP}px) + ${drag}px))`,
            transition: animate && !drag ? TRANSITION : "none",
          }}
          onTransitionEnd={(e) => e.target === e.currentTarget && onTransitionEnd()}
        >
          {SLIDES.map((item, i) => {
            const index = mod(i);
            return (
              <Reveal
                key={i}
                y={40}
                delay={0.2}
                duration={1}
                ease="tween"
                threshold={0}
                className="w-full shrink-0"
              >
                <div aria-hidden={i !== position || undefined}>
                  <SlideCard item={item} index={index} shader={shown && (i === position || i === leaving)} />
                </div>
              </Reveal>
            );
          })}
        </div>
        <div className="pointer-events-none absolute top-0 -left-4 z-[1] h-full w-4 bg-linear-to-r from-v-bg to-v-bg/0" />
        <div className="absolute top-[490px] left-1/2 flex h-[30px] -translate-x-1/2 items-center overflow-hidden rounded-lg bg-white/12">
          {USE_CASES.map((item, i) => (
            <button
              key={item.title}
              type="button"
              aria-label={`Show ${item.title}`}
              aria-current={i === active || undefined}
              onClick={() => goTo(position + (i - active))}
              className={cn("flex h-full cursor-pointer items-center py-2.5", i === 0 ? "pr-[5px] pl-2.5" : i === COUNT - 1 ? "pr-2.5 pl-[5px]" : "px-[5px]")}
            >
              <span className={cn("size-2.5 rounded-full bg-white transition-opacity", i === active ? "opacity-100" : "opacity-20")} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
