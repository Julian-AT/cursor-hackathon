"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { bulkUnlock } from "@/app/backstage/(app)/admin/submissions/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { BULK_UNLOCK_MINUTES, type BulkScope } from "@/lib/admin/submissions";
import { cn } from "@/lib/utils";

function Choice<T extends string | number>({ legend, options, value, onChange }: { legend: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div role="radiogroup" aria-label={legend} className="inline-flex w-fit rounded-md p-0.5 ring-1 ring-v-line">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn("h-7 rounded-[5px] px-3 text-[13px]", option.value === value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </FieldSet>
  );
}

/** Extends the deadline for all drafts or every team at once; the only extension that needs no redeploy. */
export function BulkUnlockDialog({ drafts, total }: { drafts: number; total: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<BulkScope>("drafts");
  const [minutes, setMinutes] = useState<number>(15);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const count = scope === "drafts" ? drafts : total;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await bulkUnlock(scope, minutes, reason);
      if (!result.ok) return setError(result.error);
      setNotice(result.message ?? null);
      setReason("");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <span className="inline-flex items-center gap-2">
      {notice ? (
        <span role="status" className="text-xs text-muted-foreground">
          {notice}
        </span>
      ) : null}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setError(null);
            setNotice(null);
          }
        }}
      >
        <DialogTrigger render={<Button variant="outline" size="sm" />}>Unlock…</DialogTrigger>
        <DialogContent className="dark font-sans sm:max-w-md">
          <form onSubmit={submit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Unlock teams</DialogTitle>
              <DialogDescription>Every team in the event, whatever the list shows. They can edit and hand in until the time runs out, counted from 18:00 or from now if later.</DialogDescription>
            </DialogHeader>
            <Choice
              legend="Who"
              value={scope}
              onChange={setScope}
              options={[
                { value: "drafts", label: `Drafts · ${drafts}` },
                { value: "everyone", label: `Everyone · ${total}` },
              ]}
            />
            <Choice legend="For" value={minutes} onChange={setMinutes} options={BULK_UNLOCK_MINUTES.map((m) => ({ value: m, label: `${m} min` }))} />
            <Field>
              <FieldLabel htmlFor="bulk-reason">Reason</FieldLabel>
              <Input id="bulk-reason" required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. GitHub outage at 17:50" />
            </Field>
            <FieldError>{error}</FieldError>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending || count === 0}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Unlock {count} {count === 1 ? "team" : "teams"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </span>
  );
}
