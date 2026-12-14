"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { setWithdrawn } from "@/app/backstage/(app)/admin/judging/actions";
import { ActionButton } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

/** Takes a duplicate or test entry out of judging (with a reason), or puts it back. */
export function WithdrawControl({ submissionId, withdrawn }: { submissionId: string; withdrawn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (withdrawn) {
    return (
      <p className="flex items-center justify-between gap-2 text-sm">
        <span>Withdrawn from judging</span>
        <ActionButton action={() => setWithdrawn(submissionId, false, null)} variant="ghost">
          Put back
        </ActionButton>
      </p>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await setWithdrawn(submissionId, true, reason);
      if (!result.ok) return setError(result.error);
      setOpen(false);
      router.refresh();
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
      <DialogTrigger render={<Button variant="ghost" size="sm" className="self-start px-0 text-muted-foreground" />}>Withdraw from judging…</DialogTrigger>
      <DialogContent className="dark font-sans sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Withdraw from judging?</DialogTitle>
            <DialogDescription>The team leaves the judges&apos; queues, the ranking and the results until you put it back.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="withdraw-reason">Reason</FieldLabel>
            <Input id="withdraw-reason" required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Duplicate of team AgentLab" />
          </Field>
          <FieldError>{error}</FieldError>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Withdraw
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
