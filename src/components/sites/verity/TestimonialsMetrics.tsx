"use client";

import { Fragment, useEffect, useRef, useState } from "react";

interface Metric {
  start: number;
  end: number;
  decimals: number;
  suffix: string;
  label: string;
}

const METRICS: readonly Metric[] = [
  { start: 0, end: 2.4, decimals: 1, suffix: "M+", label: "Tasks automated" },
  { start: 0, end: 18, decimals: 0, suffix: "hrs", label: "Saved per user, weekly" },
  { start: 10, end: 99.9, decimals: 1, suffix: "%", label: "Uptime" },
];

/** Framer "Animated Number Counter" transition: spring(stiffness 300, damping 60, mass 1) after 0.6s. */
const SPRING = { stiffness: 300, damping: 60, delayMs: 600 };

function Counter({ start, end, decimals, suffix }: Omit<Metric, "label">) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [value, setValue] = useState(start);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let timer = 0;
    const run = () => {
      let x = start;
      let v = 0;
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.064, (now - last) / 1000);
        last = now;
        for (let i = 0; i < 8; i++) {
          const a = -SPRING.stiffness * (x - end) - SPRING.damping * v;
          v += (a * dt) / 8;
          x += (v * dt) / 8;
        }
        const settled = Math.abs(end - x) < Math.abs(end - start) * 1e-4 && Math.abs(v) < 1e-3;
        setValue(settled ? end : x);
        if (!settled) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => setValue(end));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(run, SPRING.delayMs);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [start, end]);

  const heading = "text-center text-[38px] leading-[1.05] tracking-[-0.04em] tab:text-5xl tab:leading-[1.05]";
  return (
    <div className="relative">
      <h3 aria-hidden="true" className={`${heading} invisible`}>
        {end.toFixed(decimals)}
        {suffix}
      </h3>
      <h3 ref={ref} className={`${heading} absolute inset-0 text-white`}>
        {value.toFixed(decimals)}
        {suffix}
      </h3>
    </div>
  );
}

export function TestimonialsMetrics() {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-10 overflow-hidden tab:flex-row tab:gap-6 desk:gap-10">
      {METRICS.map(({ label, ...metric }, index) => (
        <Fragment key={label}>
          {index > 0 && <div aria-hidden="true" className="hidden h-[72px] w-px bg-white/12 tab:block" />}
          <div className="flex flex-col items-center justify-center gap-1.5 overflow-hidden px-4">
            <Counter {...metric} />
            <p className="text-sm leading-normal text-v-muted">{label}</p>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
