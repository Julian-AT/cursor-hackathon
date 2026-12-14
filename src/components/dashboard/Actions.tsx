"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState, useTransition } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { ActionResult } from "@/lib/action-result";

type Variant = "default" | "outline" | "ghost" | "destructive" | "link";
type Size = "default" | "sm" | "xs";

/**
 * Runs a server action and keeps its result for inline feedback. A success refreshes the page's server data: the
 * actions' `revalidatePath` didn't re-render pages viewed with search params (Teams filters, judging tabs) in place.
 */
export function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (action: () => Promise<ActionResult>, onDone?: (result: ActionResult) => void) =>
    start(async () => {
      setResult(null);
      const next = await action();
      setResult(next);
      onDone?.(next);
      if (next.ok) router.refresh();
    });
  return { pending, result, run, clear: () => setResult(null) };
}

/** The outcome next to the control: errors stay, a success message shows as quiet text. */
export function Outcome({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  if (!result.ok) return <FieldError>{result.error}</FieldError>;
  return result.message ? (
    <p role="status" className="text-sm text-muted-foreground">
      {result.message}
    </p>
  ) : null;
}

interface ActionButtonProps {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
}

/** Tier 1, reversible: runs at once and reports inline. */
export function ActionButton({ action, children, variant = "outline", size = "sm", className }: ActionButtonProps) {
  const { pending, result, run } = useAction();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button variant={variant} size={size} disabled={pending} onClick={() => run(action)} className={className}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {children}
      </Button>
      <Outcome result={result} />
    </span>
  );
}

interface InlineConfirmProps {
  action: () => Promise<ActionResult>;
  /** The verb on the first click, e.g. "Revoke". */
  label: string;
  /** The armed second click, e.g. "Confirm revoke". */
  confirmLabel: string;
  size?: Size;
}

/** Tier 2, local and destructive: a second click within 4 s, then it reverts by itself. */
export function InlineConfirm({ action, label, confirmLabel, size = "sm" }: InlineConfirmProps) {
  const [armed, setArmed] = useState(false);
  const { pending, result, run } = useAction();

  useEffect(() => {
    if (!armed || pending) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed, pending]);

  return (
    <span className="inline-flex flex-col items-end gap-1">
      {armed ? (
        <Button variant="destructive" size={size} disabled={pending} onClick={() => run(action, () => setArmed(false))}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {confirmLabel}
        </Button>
      ) : (
        <Button variant="ghost" size={size} onClick={() => setArmed(true)}>
          {label}
        </Button>
      )}
      {result && !result.ok ? <FieldError>{result.error}</FieldError> : null}
    </span>
  );
}

interface ConfirmDialogProps {
  action: () => Promise<ActionResult>;
  /** The trigger and the confirming verb, e.g. "Open judging". */
  label: string;
  title: string;
  /** One sentence: what happens. */
  consequence: ReactNode;
  variant?: Variant;
  size?: Size;
  destructive?: boolean;
  disabled?: boolean;
}

/** Tier 3, phase or global: a dialog that states the consequence in one sentence, with the verb as the button. */
export function ConfirmDialog({ action, label, title, consequence, variant = "default", size = "sm", destructive = false, disabled = false }: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const { pending, result, run, clear } = useAction();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) clear();
        }}
      >
        <AlertDialogTrigger render={<Button variant={variant} size={size} disabled={disabled} />}>{label}</AlertDialogTrigger>
        <AlertDialogContent className="dark font-sans">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{consequence}</AlertDialogDescription>
          </AlertDialogHeader>
          {result && !result.ok ? <FieldError>{result.error}</FieldError> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button variant={destructive ? "destructive" : "default"} disabled={pending} onClick={() => run(action, (next) => next.ok && setOpen(false))}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              {label}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {result?.ok && result.message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {result.message}
        </p>
      ) : null}
    </span>
  );
}
