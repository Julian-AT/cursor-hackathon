import { gsap, prefersReducedMotion } from "./motion";

const GLYPHS = ["+", "*", "#", "%", "@", "=", ":", "·", "×", "○"];

interface BurstOptions {
  /** Origin inside `container`, 0–1 of its width and height. */
  x?: number;
  y?: number;
  count?: number;
  /** Launch speed in px/s; each particle gets 40–100% of it. */
  velocity?: number;
  gravity?: number;
  /** Spread around straight up, in degrees. 360 is a full ring. */
  spread?: number;
  color?: string;
  duration?: number;
}

/**
 * ASCII-glyph confetti: a timeline that launches `count` glyphs from a point in `container` (which must be positioned)
 * and removes them when done. DOM spans moved by transform, so it adds no canvas. Empty under reduced motion.
 */
export function burst(container: HTMLElement, options: BurstOptions = {}): gsap.core.Timeline {
  const { x = 0.5, y = 0.5, count = 90, velocity = 900, gravity = 900, spread = 360, color = "#ededed", duration = 2.4 } = options;
  const tl = gsap.timeline();
  if (prefersReducedMotion()) return tl;
  const nodes: HTMLSpanElement[] = [];
  for (let index = 0; index < count; index++) {
    const node = document.createElement("span");
    node.textContent = GLYPHS[index % GLYPHS.length];
    node.setAttribute("aria-hidden", "true");
    const size = 14 + Math.random() * 30;
    Object.assign(node.style, {
      position: "absolute",
      left: `${x * 100}%`,
      top: `${y * 100}%`,
      fontFamily: "ui-monospace, monospace",
      fontSize: `${size}px`,
      lineHeight: "1",
      color,
      opacity: "0",
      pointerEvents: "none",
      willChange: "transform, opacity",
    });
    nodes.push(node);
  }
  tl.call(() => container.append(...nodes));
  nodes.forEach((node) => {
    const life = duration * (0.6 + Math.random() * 0.4);
    tl.fromTo(node, { opacity: 1, xPercent: -50, yPercent: -50 }, { opacity: 1, duration: 0.01 }, 0);
    tl.to(
      node,
      {
        duration: life,
        physics2D: { velocity: velocity * (0.4 + Math.random() * 0.6), angle: -90 + (Math.random() - 0.5) * spread, gravity, friction: 0.04 },
        rotation: (Math.random() - 0.5) * 720,
        ease: "none",
      },
      0,
    );
    tl.to(node, { opacity: 0, duration: life * 0.35, ease: "power1.in" }, life * 0.65);
  });
  tl.call(() => nodes.forEach((node) => node.remove()));
  return tl;
}
