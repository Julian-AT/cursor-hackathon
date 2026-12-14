import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Short lists repeat until a row is at least this long, so it spans wide screens. */
const MIN_ITEMS = 8;

/** Items scrolling sideways in an endless loop; the row is drawn twice so the seam never shows. */
export function Marquee({ items, seconds = 40, className }: { items: string[]; seconds?: number; className?: string }) {
  const filled = items.length === 0 ? [] : Array.from({ length: Math.ceil(MIN_ITEMS / items.length) }, () => items).flat();
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {filled.map((item, index) => (
        <li key={`${item}-${index}`} className="flex items-center whitespace-nowrap">
          <span>{item}</span>
          <span aria-hidden="true" className="mx-[1.2em] inline-block size-[0.28em] rotate-45 bg-current opacity-40" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className={cn("overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]", className)}>
      <div className="pd-marquee flex w-max will-change-transform" style={{ "--pd-marquee-s": `${seconds}s` } as CSSProperties}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
