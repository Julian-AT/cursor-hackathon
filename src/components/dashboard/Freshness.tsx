"use client";

import { RotateCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AutoRefresh } from "@/components/dashboard/AutoRefresh";

/**
 * "Updated 12 s ago" with a manual refresh, around `AutoRefresh`. `renderedAt` changes with every server render, which
 * remounts the clock; it turns red once the data is three intervals old.
 */
export function Freshness({ seconds, renderedAt }: { seconds: number; renderedAt: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs num">
      <AutoRefresh seconds={seconds} />
      <Clock key={renderedAt} seconds={seconds} />
      <RefreshButton />
    </span>
  );
}

function Clock({ seconds }: { seconds: number }) {
  const [stamp] = useState(() => Date.now());
  const [now, setNow] = useState(stamp);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const age = Math.max(0, Math.floor((now - stamp) / 1000));
  const text = age < 5 ? "Updated just now" : age < 60 ? `Updated ${age} s ago` : `Updated ${Math.floor(age / 60)} min ago`;
  return <span className={age > seconds * 3 ? "text-destructive" : "hidden text-muted-foreground sm:inline"}>{text}</span>;
}

function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label="Refresh now"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
    >
      <RotateCwIcon className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
    </button>
  );
}
