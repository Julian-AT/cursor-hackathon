"use client";

import { useState, useTransition } from "react";
import { setUnlock } from "@/app/backstage/(app)/admin/submissions/actions";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { UNLOCK_MINUTES } from "@/lib/admin/submissions";

interface UnlockControlProps {
  submissionId: string;
  /** "until 18:25 · 23 min left" while an unlock is running. */
  left: string | null;
}

export function UnlockControl({ submissionId, left }: UnlockControlProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (minutes: number) =>
    startTransition(async () => {
      const result = await setUnlock(submissionId, minutes);
      setError(result.ok ? null : result.error);
    });

  return (
    <div className="flex flex-col gap-2">
      {left ? (
        <p className="flex items-center justify-between gap-2 text-sm">
          <span>Unlocked · {left}</span>
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(0)}>
            Lock
          </Button>
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground" title="From 18:00, or from now if later">
          {left ? "Extend" : "Unlock for"}
        </span>
        <div role="group" aria-label="Unlock for" className="inline-flex divide-x divide-v-line rounded-md ring-1 ring-v-line">
          {UNLOCK_MINUTES.map((minutes) => (
            <button
              key={minutes}
              type="button"
              disabled={pending}
              onClick={() => run(minutes)}
              className="h-7 px-2.5 text-[13px] tabular-nums transition-colors duration-150 first:rounded-l-md last:rounded-r-md hover:bg-muted disabled:opacity-50"
            >
              {minutes < 60 ? `${minutes}m` : `${minutes / 60}h`}
            </button>
          ))}
        </div>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
