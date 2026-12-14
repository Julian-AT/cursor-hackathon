import Link from "next/link";
import { cn } from "@/lib/utils";

export interface Segment {
  href: string;
  label: string;
  active: boolean;
  count?: number;
}

/** A row of linked filter segments; the URL holds the state. Scrolls sideways when the row is wider than its container. */
export function Segmented({ label, items }: { label: string; items: Segment[] }) {
  return (
    <nav aria-label={label} className="inline-flex h-8 w-fit max-w-full items-center overflow-x-auto rounded-md p-0.5 ring-1 ring-v-line [scrollbar-width:none]">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[5px] px-2 text-[13px] whitespace-nowrap transition-colors duration-150 sm:px-2.5",
            item.active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
          {item.count === undefined ? null : <span className="text-muted-foreground num">{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
