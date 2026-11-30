"use client";

import { useEffect, useRef } from "react";
import { Reveal } from "./Reveal";
import { VenueAscii } from "./VenueAscii";
import { ACCENT } from "./theme";

/** Framer parallax "speed 80": the layer scrolls at 80% of page speed. */
const PARALLAX = 0.2;

export function HeroBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y > window.innerHeight * 1.5) return;
      el.style.transform = `translate3d(0, ${y * PARALLAX}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-0">
      <Reveal onMount y={0} scale={1.1} delay={0.2} duration={2.4} className="absolute inset-0">
        <div className="absolute inset-px [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_52%,#000_72%)] tab:[mask-image:radial-gradient(42%_38%_at_50%_34%,transparent_50%,#000_100%)]">
          <VenueAscii
            src="/hackathon/wu-library-learning-center.jpg"
            label="ASCII rendering of the WU Library & Learning Center in Vienna"
            color="#ffffff"
            accent={ACCENT}
            className="pointer-events-auto"
          />
        </div>
      </Reveal>
    </div>
  );
}
