import { gsap } from "./motion";

const GLYPHS = ".:-=+*#%@<>/_";

interface ScrambleOptions {
  duration?: number;
  /** Characters drawn while scrambling. */
  chars?: string;
}

/**
 * Tween that resolves `el`'s text from random glyphs into `text`, left to right. Writes `textContent` only, so user
 * text can't inject markup (GSAP's ScrambleTextPlugin writes innerHTML).
 */
export function scrambleTo(el: HTMLElement, text: string, { duration = 1.4, chars = GLYPHS }: ScrambleOptions = {}): gsap.core.Tween {
  const target = [...text];
  const state = { progress: 0 };
  const render = () => {
    const settled = Math.floor(state.progress * target.length);
    el.textContent = target
      .map((char, index) => (index < settled || char === " " ? char : chars[Math.floor(Math.random() * chars.length)]))
      .join("");
  };
  return gsap.to(state, {
    progress: 1,
    duration,
    ease: "power1.inOut",
    onStart: render,
    onUpdate: render,
    onComplete: () => {
      el.textContent = text;
    },
  });
}
