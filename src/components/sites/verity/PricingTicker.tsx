"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Reveal } from "./Reveal";

const SPEED = 25;
const HOVER_FACTOR = 0.7;
const GAP = 64;
const COPIES = 4;

const LOGOS: readonly { name: string; width: number; height: number; viewBox: string; paths: ReactNode }[] = [
  {
    name: "Corebit",
    width: 21,
    height: 28,
    viewBox: "0 0 21 28",
    paths: (
      <>
        <path d="M 10.5 0 L 14.318 3.733 L 0 17.733 L 0 10.267 Z" />
        <path d="M 2.036 19.724 L 10.5 28 L 21 17.733 L 21 10.267 L 14.318 3.733 L 0 17.733 L 0.003 17.736 L 14.318 3.733 L 14.318 14.467 L 7.875 20.767 L 7.875 14.093 Z" />
      </>
    ),
  },
  {
    name: "Lumen Labs",
    width: 26,
    height: 26,
    viewBox: "0 0 26 26",
    paths: (
      <>
        <path d="M 10.828 26 L 9.998 26 C 7.842 26 6.545 26 5.555 25.815 L 11.288 18.222 Z" />
        <path d="M 20.311 25.838 C 19.338 25.999 18.062 26 16.002 26 L 15.021 26 L 14.558 18.22 Z" />
        <path d="M 25.786 20.586 C 25.745 20.785 25.695 20.973 25.635 21.153 C 25.242 22.332 24.551 23.369 23.651 24.179 L 17.186 16.929 Z" />
        <path d="M 2.266 24.101 C 1.407 23.303 0.746 22.295 0.365 21.153 C 0.299 20.955 0.244 20.749 0.2 20.527 L 8.661 16.93 Z" />
        <path d="M 26 16.002 C 26 16.733 25.998 17.365 25.991 17.92 L 18.312 14.954 L 26 14.954 Z" />
        <path d="M 7.538 14.954 L 0.007 17.862 C 0 17.321 0 16.708 0 16.002 L 0 14.954 Z" />
        <path d="M 16.002 0 C 18.707 0 20.06 0 21.153 0.365 C 23.269 1.071 24.929 2.731 25.635 4.847 C 26 5.94 26 7.293 26 9.998 L 26 13.01 L 17.881 13.01 L 23.737 10.521 L 22 9.368 L 16.318 11.562 L 18.985 8.033 L 17.067 7.508 L 14.122 10.808 L 13.903 7.091 L 11.949 7.091 L 11.726 10.808 L 8.783 7.508 L 6.866 8.033 L 9.53 11.561 L 3.851 9.368 L 2.114 10.521 L 7.969 13.01 L 0 13.01 L 0 9.998 C 0 7.293 0 5.94 0.365 4.847 C 1.071 2.731 2.731 1.071 4.847 0.365 C 5.94 0 7.293 0 9.998 0 Z" />
      </>
    ),
  },
  {
    name: "Aerix",
    width: 29,
    height: 24,
    viewBox: "0 0 29 24",
    paths: (
      <path d="M 22.132 24 C 25.939 23.921 29 20.764 29 16.883 C 29 14.996 28.261 13.186 26.945 11.851 L 15.263 0 L 15.263 7.366 C 15.263 8.598 15.746 9.78 16.604 10.651 L 19.341 13.427 L 19.348 13.434 L 23.937 18.089 C 24.086 18.241 24.086 18.486 23.937 18.637 C 23.788 18.788 23.546 18.788 23.397 18.637 L 21.816 17.032 L 7.184 17.032 L 5.603 18.637 C 5.454 18.788 5.212 18.788 5.063 18.637 C 4.914 18.486 4.914 18.241 5.063 18.089 L 9.652 13.434 L 9.659 13.427 L 12.396 10.651 C 13.254 9.78 13.737 8.598 13.737 7.366 L 13.737 0 L 2.055 11.851 C 0.739 13.186 0 14.996 0 16.883 C 0 20.764 3.061 23.921 6.868 24 Z" />
    ),
  },
  {
    name: "Driftwave",
    width: 34,
    height: 25,
    viewBox: "0 0 33.531 24.386",
    paths: (
      <path d="M 14.407 0.365 C 12.156 1.077 10.323 3.342 6.657 7.873 C 2.134 13.462 -0.127 16.256 0.005 18.623 C 0.095 20.216 0.798 21.71 1.966 22.786 C 3.702 24.386 7.279 24.386 14.433 24.386 L 14.831 24.386 C 16.581 24.386 18.237 23.593 19.337 22.233 C 22.961 17.754 24.773 15.515 27.114 15.178 C 27.683 15.096 28.26 15.096 28.83 15.178 C 30.399 15.404 31.731 16.485 33.531 18.523 C 30.652 13.123 25.366 2.34 19.125 0.365 C 17.589 -0.122 15.943 -0.122 14.407 0.365 Z" />
    ),
  },
];

function LogoGroup({ hidden }: { hidden: boolean }) {
  return (
    <li aria-hidden={hidden || undefined} className="flex h-[35px] flex-none items-center gap-16">
      {LOGOS.map((logo, i) => (
        <Reveal
          key={logo.name}
          y={24}
          ease="tween"
          duration={1.5}
          delay={i === 0 ? 0 : 0.1}
          className="flex flex-none items-center gap-2"
        >
          <svg
            viewBox={logo.viewBox}
            width={logo.width}
            height={logo.height}
            fill="#fff"
            overflow="visible"
            aria-hidden="true"
          >
            {logo.paths}
          </svg>
          <span className="font-inter text-lg leading-[1.2] font-medium tracking-[-0.03em] whitespace-pre text-white">
            {logo.name}
          </span>
        </Reveal>
      ))}
    </li>
  );
}

/** Customer logo marquee: scrolls left at 25px/s, slows to 70% while hovered (Framer "Ticker"). */
export function PricingTicker() {
  const trackRef = useRef<HTMLUListElement>(null);
  const hovered = useRef(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let offset = 0;
    let last = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const first = track.firstElementChild as HTMLElement | null;
      const period = first ? first.offsetWidth + GAP : 0;
      offset += (SPEED * (hovered.current ? HOVER_FACTOR : 1) * (now - last)) / 1000;
      last = now;
      if (period > 0) offset %= period;
      track.style.transform = `translateX(${-offset}px)`;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className="flex h-12 w-full max-w-[600px] items-center overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,#000_25%,#000_75%,transparent_100%)]"
      onPointerEnter={() => {
        hovered.current = true;
      }}
      onPointerLeave={() => {
        hovered.current = false;
      }}
    >
      <ul ref={trackRef} className="flex items-center gap-16 will-change-transform">
        {Array.from({ length: COPIES }, (_, i) => (
          <LogoGroup key={i} hidden={i > 0} />
        ))}
      </ul>
    </div>
  );
}
