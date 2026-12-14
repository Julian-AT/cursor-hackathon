import { formatVienna, relativeVienna } from "@/lib/vienna-time";

/** "3 min ago" / "18:04" in event time, with the full date on hover. Rendered on the server at `now`. */
export function RelativeTime({ date, now }: { date: Date; now: Date }) {
  return (
    <time dateTime={date.toISOString()} title={formatVienna(date)} className="tabular-nums">
      {relativeVienna(date, now)}
    </time>
  );
}
