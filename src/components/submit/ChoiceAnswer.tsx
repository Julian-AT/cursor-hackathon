"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { type Field as FormField, OTHER_MAX, otherAnswer } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";

const LETTERS = "ABCDEFGHIJ";
/** The radio value of the "Other" card; never a real option, since options are short plain text. */
const OTHER = "\u0000other";

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/**
 * Choice cards. Single choice submits when an option is clicked or its letter pressed (arrow keys only move the
 * selection, Enter confirms); multi toggles and submits with Enter or OK. A suggested option is picked with Tab.
 * Fields with `other` end in an "Other" card that opens a text field for one typed answer.
 */
export function ChoiceAnswer({
  field,
  labelledBy,
  value,
  suggestion,
  onSubmit,
  onChange,
}: {
  field: FormField;
  labelledBy: string;
  value: Answer | undefined;
  /** Single choice only: an option to offer with Tab while nothing is picked. */
  suggestion?: Answer;
  onSubmit: (raw: string | string[]) => void;
  onChange: (raw: string | string[]) => void;
}) {
  const id = useId();
  const otherInput = useRef<HTMLInputElement>(null);
  const options = field.options ?? [];
  const multiple = field.type === "multi";
  const initialOther = otherAnswer(field, value);
  const [picked, setPicked] = useState<string[]>(
    (Array.isArray(value) ? value : typeof value === "string" ? [value] : []).filter((item) => options.includes(item)),
  );
  const [otherOn, setOtherOn] = useState(initialOther !== null);
  const [otherText, setOtherText] = useState(initialOther ?? "");

  const suggested =
    !multiple && picked.length === 0 && !otherOn && typeof suggestion === "string" && options.includes(suggestion) ? suggestion : null;

  const current = (nextPicked: string[], nextOtherOn: boolean, nextText: string): string | string[] => {
    const typed = nextOtherOn && nextText.trim() ? [nextText] : [];
    return multiple ? [...nextPicked, ...typed] : (typed[0] ?? (nextOtherOn ? "" : (nextPicked[0] ?? "")));
  };
  const update = (nextPicked: string[], nextOtherOn: boolean, nextText: string) => {
    setPicked(nextPicked);
    setOtherOn(nextOtherOn);
    setOtherText(nextText);
    onChange(current(nextPicked, nextOtherOn, nextText));
  };
  const focusOther = () => requestAnimationFrame(() => otherInput.current?.focus());

  const toggle = (option: string) => update(picked.includes(option) ? picked.filter((p) => p !== option) : [...picked, option], otherOn, otherText);
  const toggleOther = () => {
    update(picked, !otherOn, otherText);
    if (!otherOn) focusOther();
  };
  const pick = (option: string, submit: boolean) => {
    if (option === OTHER) {
      update([], true, otherText);
      focusOther();
      return;
    }
    update([option], false, otherText);
    if (submit) onSubmit(option);
  };
  const submit = () => onSubmit(current(picked, otherOn, otherText));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (event.key === "Tab" && suggested && !event.shiftKey) {
        event.preventDefault();
        pick(suggested, false);
        return;
      }
      if (event.key === "Enter") {
        if (event.target instanceof HTMLElement && event.target.closest("a")) return;
        if (!multiple && !picked[0] && !otherOn) return;
        event.preventDefault();
        submit();
        return;
      }
      const index = LETTERS.indexOf(event.key.toUpperCase());
      const count = options.length + (field.other ? 1 : 0);
      if (event.key.length !== 1 || index < 0 || index >= count) return;
      event.preventDefault();
      const isOther = index === options.length;
      if (multiple) {
        if (isOther) toggleOther();
        else toggle(options[index]);
      } else pick(isOther ? OTHER : options[index], !isOther);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const card = (key: string, label: string, index: number, control: React.ReactNode) => (
    <FieldLabel key={key} htmlFor={`${id}-${index}`}>
      <Field orientation="horizontal">
        <Kbd aria-hidden="true">{LETTERS[index]}</Kbd>
        <FieldContent>
          <FieldTitle className="text-base font-normal">
            {label}
            {key === suggested ? <span className="sr-only">(suggested, press Tab to pick)</span> : null}
          </FieldTitle>
        </FieldContent>
        {key === suggested ? (
          // Looks like the Tab button in text fields; a span because the whole card is already the control.
          <span aria-hidden="true" className={buttonVariants({ variant: "secondary", size: "xs" })}>
            Tab
          </span>
        ) : null}
        {control}
      </Field>
    </FieldLabel>
  );

  const otherField =
    field.other && otherOn ? (
      <Input
        ref={otherInput}
        aria-label="Your answer"
        placeholder="Type your answer…"
        maxLength={OTHER_MAX}
        value={otherText}
        onChange={(event) => update(picked, true, event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          submit();
        }}
        className="h-10 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
      />
    ) : null;

  if (multiple) {
    return (
      <FieldGroup data-slot="checkbox-group" role="group" aria-labelledby={labelledBy} className="gap-2">
        <FieldDescription>Choose as many as you like{field.max ? ` (up to ${field.max})` : ""}.</FieldDescription>
        {options.map((option, index) =>
          card(option, option, index, <Checkbox id={`${id}-${index}`} checked={picked.includes(option)} onCheckedChange={() => toggle(option)} />),
        )}
        {field.other
          ? card(OTHER, "Other", options.length, <Checkbox id={`${id}-${options.length}`} checked={otherOn} onCheckedChange={toggleOther} />)
          : null}
        {otherField}
      </FieldGroup>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <RadioGroup
        aria-labelledby={labelledBy}
        value={otherOn ? OTHER : (picked[0] ?? null)}
        onValueChange={(next, details) => pick(String(next), details.event.type !== "keydown")}
        className="gap-2"
      >
        {options.map((option, index) => card(option, option, index, <RadioGroupItem id={`${id}-${index}`} value={option} />))}
        {field.other ? card(OTHER, "Other", options.length, <RadioGroupItem id={`${id}-${options.length}`} value={OTHER} />) : null}
      </RadioGroup>
      {otherField}
    </div>
  );
}
