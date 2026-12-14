"use client";

import { MegaphoneIcon } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { setNotice } from "@/app/backstage/(app)/actions";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { NOTICE_MAX } from "@/lib/event-state";

/** The staff notice line shown on top of every backstage page. */
export function NoticeBar({ text, time }: { text: string; time: string }) {
  return (
    <div role="status" className="flex items-center gap-2 border-b border-v-line bg-muted/40 px-4 py-2 text-sm text-foreground tab:px-6">
      <MegaphoneIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">{text}</span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{time}</span>
    </div>
  );
}

/** Admin: post or clear the notice. */
export function NoticeForm({ current }: { current: string | null }) {
  const [text, setText] = useState(current ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (value: string) =>
    startTransition(async () => {
      const result = await setNotice(value);
      setError(result.ok ? null : result.error);
      if (result.ok && !value) setText("");
    });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(text);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <Input aria-label="Notice for all staff" maxLength={NOTICE_MAX} placeholder="Notice for all staff, e.g. Final starts 19:15 in H1" value={text} onChange={(event) => setText(event.target.value)} className="h-8" />
        <Button type="submit" size="sm" disabled={pending || text.trim() === (current ?? "")} className="h-8">
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Post
        </Button>
        {current ? (
          <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => run("")} className="h-8">
            Clear
          </Button>
        ) : null}
      </div>
      <FieldError>{error}</FieldError>
    </form>
  );
}
