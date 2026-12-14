import Link from "next/link";
import type { ReactNode } from "react";

export interface Figure {
  label: string;
  value: ReactNode;
  /** The list this number counts; a figure without one should usually not be shown. */
  href?: string;
  /** Draws the eye: the number needs someone. */
  alert?: boolean;
}

/** Inline value/label pairs divided by hairlines, each a link to what it counts (the whole cell is the target). */
export function Figures({ items }: { items: Figure[] }) {
  return (
    <dl className="flex flex-wrap divide-x divide-v-line border-y border-v-line">
      {items.map((item) => (
        <div key={item.label} className="relative flex min-w-28 flex-col-reverse px-4 py-3 transition-colors duration-150 has-[a:hover]:bg-muted/40">
          <dt className="text-xs text-muted-foreground">
            {item.href ? (
              <Link href={item.href} className="after:absolute after:inset-0">
                {item.label}
              </Link>
            ) : (
              item.label
            )}
          </dt>
          <dd className={`text-xl leading-7 tabular-nums ${item.alert ? "text-destructive" : "text-foreground"}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
