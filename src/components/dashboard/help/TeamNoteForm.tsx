"use client";

import { type FormEvent, useState } from "react";
import { addTeamNote } from "@/app/backstage/(app)/help/actions";
import { useAction } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { NOTE_MAX } from "@/lib/help/rules";

export function TeamNoteForm({ submissionId }: { submissionId: string }) {
  const [body, setBody] = useState("");
  const { pending, result, run } = useAction();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(
      () => addTeamNote(submissionId, body),
      (next) => next.ok && setBody(""),
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Field>
        <FieldLabel htmlFor={`note-${submissionId}`} className="sr-only">
          Add a note
        </FieldLabel>
        <Textarea
          id={`note-${submissionId}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={NOTE_MAX}
          rows={2}
          placeholder="What did you see or help with?"
        />
        {result && !result.ok ? <FieldError>{result.error}</FieldError> : null}
      </Field>
      <Button type="submit" size="sm" variant="outline" disabled={pending || !body.trim()} className="self-end">
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Add note
      </Button>
    </form>
  );
}
