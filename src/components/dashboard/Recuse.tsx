"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { recuse } from "@/app/backstage/(app)/judging/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

/** "I know this team": hands the evaluation back with a reason, then returns to the queue. */
export function RecuseDialog({ evaluationId, team }: { evaluationId: string; team: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await recuse(evaluationId, reason);
      if (!result.ok) return setError(result.error);
      router.replace("/backstage/judging");
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger render={<Button variant="link" size="sm" className="px-0 text-muted-foreground" />}>I know this team</DialogTrigger>
      <DialogContent className="dark font-sans sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Hand back {team}?</DialogTitle>
            <DialogDescription>Another judge will score it. Your scores for this team are removed.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="recuse-reason">How you know them</FieldLabel>
            <Input id="recuse-reason" required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. A colleague is on the team" />
          </Field>
          <FieldError>{error}</FieldError>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Hand back
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
