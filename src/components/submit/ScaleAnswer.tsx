"use client";

import { useEffect, useId, useState } from "react";
import { Field, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { type Field as FormField, scaleRange } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";

/** A row of numbered choice cards: click or press the number key; arrow keys move, Enter confirms. `options` may hold the [low, high] end labels. */
export function ScaleAnswer({
  field,
  labelledBy,
  value,
  onChange,
  onSubmit,
}: {
  field: FormField;
  labelledBy: string;
  value: Answer | undefined;
  onChange: (raw: number) => void;
  onSubmit: (raw: number) => void;
}) {
  const id = useId();
  const [min, max] = scaleRange(field);
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const [low, high] = field.options ?? [];
  const [picked, setPicked] = useState<number | null>(typeof value === "number" ? value : null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Enter" && picked !== null) {
        event.preventDefault();
        onSubmit(picked);
        return;
      }
      const n = Number(event.key);
      if (event.key.length !== 1 || !Number.isInteger(n) || n < min || n > max) return;
      event.preventDefault();
      onSubmit(n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [min, max, picked, onSubmit]);

  return (
    <div className="flex flex-col gap-2">
      <RadioGroup
        aria-labelledby={labelledBy}
        value={picked}
        onValueChange={(next, details) => {
          setPicked(Number(next));
          onChange(Number(next));
          if (details.event.type !== "keydown") onSubmit(Number(next));
        }}
        className="grid auto-cols-fr grid-flow-col gap-2"
      >
        {steps.map((n) => (
          <FieldLabel key={n} htmlFor={`${id}-${n}`}>
            <Field orientation="horizontal" className="justify-center">
              <RadioGroupItem id={`${id}-${n}`} value={n} />
              <FieldTitle className="text-base font-normal tabular-nums">{n}</FieldTitle>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {low || high ? (
        <FieldDescription className="flex justify-between text-xs">
          <span>{low}</span>
          <span>{high}</span>
        </FieldDescription>
      ) : null}
    </div>
  );
}
