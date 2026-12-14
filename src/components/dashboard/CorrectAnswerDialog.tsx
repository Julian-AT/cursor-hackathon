"use client";

import { PencilIcon } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { correctAnswer } from "@/app/backstage/(app)/admin/submissions/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { REASON_MIN } from "@/lib/admin/submissions";
import { type Field as FormField, otherAnswer, type Section } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";
import { cn } from "@/lib/utils";

interface CorrectAnswerDialogProps {
  /** The staff label of the question. */
  label: string;
  submissionId: string;
  section: Section;
  field: FormField;
  value: Answer | undefined;
  /** Placement of the pencil trigger in the caller's layout. */
  className?: string;
}

type Draft = string | string[];

function initialDraft(field: FormField, value: Answer | undefined): Draft {
  if (field.type === "multi") return Array.isArray(value) ? value : [];
  if (Array.isArray(value)) return value.join(", ");
  return value === undefined ? "" : String(value);
}

/** What the server's validator expects for each field type; scale answers travel as numbers. */
function toRaw(field: FormField, draft: Draft): unknown {
  if (field.type === "scale") return typeof draft === "string" && draft.trim() ? Number(draft) : null;
  return draft;
}

export function CorrectAnswerDialog({ label, submissionId, section, field, value, className }: CorrectAnswerDialogProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(field, value));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = `correct-${section}-${field.id}`;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setDraft(initialDraft(field, value));
    setReason("");
    setError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await correctAnswer(submissionId, section, field.id, toRaw(field, draft), reason);
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            title="Correct"
            className={cn(
              "text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
              className,
            )}
            aria-label={`Correct: ${label}`}
          />
        }
      >
        <PencilIcon />
      </DialogTrigger>
      <DialogContent className="dark font-sans sm:max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Correct answer</DialogTitle>
            <DialogDescription>{field.prompt}</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor={inputId}>New answer</FieldLabel>
            <AnswerEditor id={inputId} field={field} draft={draft} onChange={setDraft} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${inputId}-reason`}>Reason</FieldLabel>
            <Textarea
              id={`${inputId}-reason`}
              required
              minLength={REASON_MIN}
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Team asked at the desk to switch track"
            />
          </Field>
          <FieldError>{error}</FieldError>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Save correction
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface AnswerEditorProps {
  id: string;
  field: FormField;
  draft: Draft;
  onChange: (draft: Draft) => void;
}

function AnswerEditor({ id, field, draft, onChange }: AnswerEditorProps) {
  const text = typeof draft === "string" ? draft : "";
  switch (field.type) {
    case "longtext":
      return <Textarea id={id} rows={5} maxLength={field.max ?? undefined} value={text} onChange={(event) => onChange(event.target.value)} />;
    case "scale":
      return (
        <Input id={id} type="number" min={field.min ?? 1} max={field.max ?? 5} value={text} onChange={(event) => onChange(event.target.value)} />
      );
    case "single":
      return <SingleEditor id={id} field={field} value={text} onChange={onChange} />;
    case "multi":
      return <MultiEditor id={id} field={field} value={Array.isArray(draft) ? draft : []} onChange={onChange} />;
    default:
      return (
        <Input
          id={id}
          maxLength={field.type === "handles" ? undefined : (field.max ?? undefined)}
          placeholder={field.type === "handles" ? "login, another-login" : undefined}
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
}

function SingleEditor({ id, field, value, onChange }: { id: string; field: FormField; value: string; onChange: (draft: string) => void }) {
  const other = otherAnswer(field, value);
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup id={id} value={other === null ? value : null} onValueChange={(next) => onChange(String(next))}>
        {(field.options ?? []).map((option) => (
          <Label key={option} className="font-normal">
            <RadioGroupItem value={option} />
            {option}
          </Label>
        ))}
      </RadioGroup>
      {field.other ? (
        <Input aria-label="Other answer" placeholder="Other…" value={other ?? ""} onChange={(event) => onChange(event.target.value)} />
      ) : null}
    </div>
  );
}

function MultiEditor({ id, field, value, onChange }: { id: string; field: FormField; value: string[]; onChange: (draft: string[]) => void }) {
  const options = field.options ?? [];
  const picked = value.filter((item) => options.includes(item));
  const other = otherAnswer(field, value) ?? "";
  const withOther = (items: string[], typed: string) => (typed.trim() ? [...items, typed] : items);
  return (
    <div id={id} className="flex flex-col gap-3">
      {options.map((option) => (
        <Label key={option} className="font-normal">
          <Checkbox
            checked={picked.includes(option)}
            onCheckedChange={(checked) => onChange(withOther(checked ? [...picked, option] : picked.filter((item) => item !== option), other))}
          />
          {option}
        </Label>
      ))}
      {field.other ? (
        <Input aria-label="Other answer" placeholder="Other…" value={other} onChange={(event) => onChange(withOther(picked, event.target.value))} />
      ) : null}
    </div>
  );
}
