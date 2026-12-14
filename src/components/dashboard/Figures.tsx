import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface Figure {
  label: string;
  value: ReactNode;
  /** The list this number counts; the whole card links there. */
  href?: string;
  /** Draws the eye: the number needs someone. */
  alert?: boolean;
  /** Top right: a badge, a percentage. */
  badge?: ReactNode;
  /** One line under the number: what it means or what's next. */
  hint?: ReactNode;
}

const COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 *:last:col-span-2 lg:grid-cols-3 lg:*:last:col-span-1",
};

/** KPI cards: label, big number, an optional badge and hint; each links to what it counts. The row fills its width at any count. */
export function Figures({ items, className }: { items: Figure[]; className?: string }) {
  return (
    <div className={cn("grid gap-3 md:gap-4", COLUMNS[items.length] ?? "grid-cols-2 lg:grid-cols-4", className)}>
      {items.map((item) => (
        <Card
          key={item.label}
          className={cn("relative gap-2 transition-colors duration-150", item.href && "has-[a:hover]:bg-muted/60", item.alert && "ring-destructive/40")}
        >
          <CardHeader>
            <CardDescription className="flex items-center gap-1">
              {item.href ? (
                <Link href={item.href} className="after:absolute after:inset-0 after:rounded-[inherit]">
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
              {item.href ? <ChevronRightIcon aria-hidden="true" className="size-3.5 opacity-60" /> : null}
            </CardDescription>
            <CardTitle className={cn("num text-2xl font-semibold tracking-tight md:text-3xl", item.alert ? "text-destructive" : "text-foreground")}>{item.value}</CardTitle>
            {item.badge ? <CardAction>{item.badge}</CardAction> : null}
          </CardHeader>
          {item.hint ? <p className="num px-(--card-spacing) text-xs text-muted-foreground">{item.hint}</p> : null}
        </Card>
      ))}
    </div>
  );
}
