"use client";

import { useState, useTransition } from "react";
import { setUnlock } from "@/app/backstage/(app)/admin/submissions/actions";
import { Badge } from "@/components/ui/badge";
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
    <div className="flex flex-col gap-3">
      {left ? (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant="secondary" className="font-normal">
              Unlocked
            </Badge>
            <span className="num text-muted-foreground">{left}</span>
          </span>
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(0)}>
            Lock
          </Button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{left ? "Extend" : "Unlock for"}</span>
        <div role="group" aria-label={left ? "Extend by" : "Unlock for"} className="flex flex-wrap gap-1.5">
          {UNLOCK_MINUTES.map((minutes) => (
            <Button key={minutes} variant="outline" size="sm" disabled={pending} onClick={() => run(minutes)} className="num">
              {minutes < 60 ? `${minutes}m` : `${minutes / 60}h`}
            </Button>
          ))}
        </div>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
