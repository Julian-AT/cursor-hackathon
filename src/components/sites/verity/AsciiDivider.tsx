import { Reveal } from "./Reveal";

/** Repeating character band; long enough to cover wide screens at 12px monospace. */
const PATTERN = "· · · ─ ─ ─ · · · ═ · · · ─ ─ ─ · · · + ".repeat(18);

/** Thin animated ASCII line between sections: a soft highlight sweeps along a row of glyphs. */
export function AsciiDivider() {
  return (
    <div aria-hidden="true" className="px-5">
      <div className="mx-auto max-w-[1300px] overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
        <Reveal x={-48} y={0} duration={1.6} ease="tween" threshold={0}>
          <p className="v-divider font-mono text-xs leading-4 whitespace-nowrap select-none">{PATTERN}</p>
        </Reveal>
      </div>
    </div>
  );
}
