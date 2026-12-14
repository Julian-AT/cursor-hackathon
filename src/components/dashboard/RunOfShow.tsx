import type { ReactNode } from "react";
import { Section } from "@/components/dashboard/Section";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { inMinutes, type ScheduleItem, type ScheduleNow, scheduleNow } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { clockVienna } from "@/lib/vienna-time";

function nextLine(status: ScheduleNow): string {
  if (status.next && status.minutesToNext !== null) {
    return `${status.next.title} at ${clockVienna(new Date(status.next.time))}, ${inMinutes(status.minutesToNext)}`;
  }
  return "The day is over.";
}

interface RunOfShowProps {
  items: readonly ScheduleItem[];
  now: Date;
  /** Right-aligned in the card header, e.g. a link to edit it. */
  action?: ReactNode;
}

/** The day as a vertical timeline: past items muted, the current one marked "Now", with the countdown to the next. */
export function RunOfShow({ items, now, action }: RunOfShowProps) {
  const status = scheduleNow(items, now);
  const time = now.getTime();
  return (
    <Section title="Run of show" description={status.next ? `Next: ${nextLine(status)}` : nextLine(status)} action={action}>
      <div className="flex flex-col gap-4">
        <Progress value={Math.round(status.progress * 100)} aria-label="Progress through the day" />
        <ol aria-label="Run of show" className="flex flex-col">
          {items.map((item, index) => {
            const current = item.id === status.current?.id;
            const past = !current && new Date(item.time).getTime() <= time;
            return (
              <li
                key={item.id}
                aria-current={current ? "step" : undefined}
                className="grid grid-cols-[2.75rem_0.625rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0"
              >
                <time dateTime={item.time} className={cn("num text-sm leading-5", current ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {clockVienna(new Date(item.time))}
                </time>
                <span aria-hidden="true" className="relative flex justify-center">
                  {index < items.length - 1 ? (
                    <span className={cn("absolute top-4 -bottom-4 w-px", past || current ? "bg-foreground/30" : "bg-border")} />
                  ) : null}
                  <span
                    className={cn(
                      "relative mt-1.5 size-2.5 rounded-full",
                      current ? "bg-foreground ring-4 ring-foreground/15" : past ? "bg-muted-foreground/50" : "bg-card ring-1 ring-border ring-inset",
                    )}
                  />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn("text-sm leading-5", current ? "font-medium text-foreground" : past ? "text-muted-foreground" : "text-foreground")}>
                      {item.title}
                    </span>
                    {current ? <Badge>Now</Badge> : null}
                  </span>
                  {item.detail ? <span className="text-xs text-pretty text-muted-foreground">{item.detail}</span> : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

/** One line for a page header or banner: "Now: Lunch · Next: Build ends at 18:00, in 25 min". */
export function NextUp({ items, now, className }: { items: readonly ScheduleItem[]; now: Date; className?: string }) {
  const status = scheduleNow(items, now);
  if (status.state === "over") return null;
  return (
    <p className={cn("num min-w-0 truncate text-sm text-muted-foreground", className)}>
      {status.current ? (
        <>
          <span className="text-foreground">Now: {status.current.title}</span>
          {" · "}
        </>
      ) : null}
      Next: {nextLine(status)}
    </p>
  );
}
