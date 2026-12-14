"use client";

import { type FormEvent, useState } from "react";
import { savePrizes } from "@/app/backstage/(app)/admin/settings/actions";
import { Outcome, useAction } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { type Prize, PRIZE_DESCRIPTION_MAX, PRIZE_NAME_MAX, PRIZE_SLOTS, type PrizeSlot, type Prizes } from "@/lib/event-settings";

const EMPTY: Prize = { name: "", description: "" };

/** A name and a short description per track prize and for the overall winner; empty slots are left out. */
export function PrizesForm({ prizes }: { prizes: Prizes }) {
  const [values, setValues] = useState<Prizes>(prizes);
  const { pending, result, run } = useAction();

  const update = (slot: PrizeSlot, patch: Partial<Prize>) => setValues((current) => ({ ...current, [slot]: { ...(current[slot] ?? EMPTY), ...patch } }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(() => savePrizes(values));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
        {PRIZE_SLOTS.map((slot, index) => (
          <FieldSet key={slot} className="gap-3">
            <FieldLegend variant="label">{slot}</FieldLegend>
            <Field>
              <FieldLabel htmlFor={`prize-${index}-name`} className="sr-only">
                {slot}: prize name
              </FieldLabel>
              <Input id={`prize-${index}-name`} placeholder="Prize name" maxLength={PRIZE_NAME_MAX} value={values[slot]?.name ?? ""} onChange={(event) => update(slot, { name: event.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor={`prize-${index}-description`} className="sr-only">
                {slot}: description
              </FieldLabel>
              <Textarea
                id={`prize-${index}-description`}
                placeholder="Short description (optional)"
                rows={2}
                maxLength={PRIZE_DESCRIPTION_MAX}
                value={values[slot]?.description ?? ""}
                onChange={(event) => update(slot, { description: event.target.value })}
              />
            </Field>
          </FieldSet>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Save prizes
        </Button>
        <Outcome result={result} />
      </div>
    </form>
  );
}
