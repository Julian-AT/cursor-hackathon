const VIENNA_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Vienna",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const VIENNA_CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const VIENNA_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna", year: "numeric", month: "2-digit", day: "2-digit" });

/** "18 Dec, 18:00" in event time, whatever the server's time zone. */
export function formatVienna(date: Date): string {
  return VIENNA_TIME.format(date);
}

/** "18:04" in event time. */
export function clockVienna(date: Date): string {
  return VIENNA_CLOCK.format(date);
}

/** "just now" and "3 min ago" within the hour, "18:04" on the same Vienna day, else "17 Dec, 20:00". */
export function relativeVienna(date: Date, now: Date): string {
  const ago = now.getTime() - date.getTime();
  if (ago >= 0 && ago < 60_000) return "just now";
  if (ago >= 0 && ago < 3_600_000) return `${Math.floor(ago / 60_000)} min ago`;
  return VIENNA_DAY.format(date) === VIENNA_DAY.format(now) ? clockVienna(date) : formatVienna(date);
}

/** "12 min left", "1 h 5 min left", rounded up to the minute; null once `until` has passed. */
export function minutesLeft(until: Date, now: Date): string | null {
  const ms = until.getTime() - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${minutes} min left`;
  return rest === 0 ? `${hours} h left` : `${hours} h ${rest} min left`;
}
