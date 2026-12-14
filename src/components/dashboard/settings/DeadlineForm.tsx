"use client";

import { type FormEvent, useState } from "react";
import { setDeadline } from "@/app/backstage/(app)/admin/settings/actions";
import { Outcome, useAction } from "@/components/dashboard/Actions";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { closesDrafts, deadlineInputValue, effectiveDeadline, parseDeadlineInput } from "@/lib/event-settings";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { formatVienna } from "@/lib/vienna-time";

interface DeadlineFormProps {
  /** The effective deadline (ISO). */
  deadline: string;
  overridden: boolean;
  drafts: number;
}

/** The submission deadline in Vienna time; moving it to now or earlier with drafts open asks first. */
export function DeadlineForm({ deadline, overridden, drafts }: DeadlineFormProps) {
  const [value, setValue] = useState(deadlineInputValue(deadline));
  const [confirming, setConfirming] = useState<string | null | undefined>(undefined);
  const { pending, result, run } = useAction();

  const save = (input: string | null, confirmed: boolean) => run(() => setDeadline(input, confirmed), (next) => next.ok && setConfirming(undefined));

  const request = (input: string | null) => {
    const parsed = input === null ? { ok: true as const, value: effectiveDeadline(null) } : parseDeadlineInput(input);
    if (parsed.ok && closesDrafts(parsed.value, new Date(), drafts)) return setConfirming(input);
    save(input, false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    request(value);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="deadline" className="flex items-center gap-2">
          Submissions close
          {overridden ? <Badge variant="outline">Moved</Badge> : null}
        </FieldLabel>
        <Input id="deadline" type="datetime-local" step={60} required value={value} onChange={(event) => setValue(event.target.value)} className="num w-full sm:w-60" />
        <FieldDescription className="num">
          Vienna time. Planned: {formatVienna(new Date(SUBMISSION_DEADLINE))}. Moving it doesn&apos;t move the run of show.
        </FieldDescription>
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending && confirming === undefined ? <Spinner data-icon="inline-start" /> : null}
          Save deadline
        </Button>
        {overridden ? (
          <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => request(null)}>
            Back to {formatVienna(new Date(SUBMISSION_DEADLINE))}
          </Button>
        ) : null}
      </div>
      {confirming === undefined ? <Outcome result={result} /> : null}

      <AlertDialog open={confirming !== undefined} onOpenChange={(open) => !open && setConfirming(undefined)}>
        <AlertDialogContent className="dark font-sans">
          <AlertDialogHeader>
            <AlertDialogTitle>Close submissions now?</AlertDialogTitle>
            <AlertDialogDescription>
              {drafts} {drafts === 1 ? "team is" : "teams are"} still drafting. A deadline in the past closes their submissions at once; only an unlock lets them
              hand in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirming !== undefined && result && !result.ok ? <Outcome result={result} /> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => confirming !== undefined && save(confirming, true)}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Close submissions
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
