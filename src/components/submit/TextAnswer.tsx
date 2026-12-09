"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Textarea } from "@/components/ui/textarea";
import type { Field } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";
import { suggestionRest } from "@/lib/submission/suggestions";
import { cn } from "@/lib/utils";

const PLACEHOLDERS: Partial<Record<Field["type"], string>> = {
  text: "Type your answer here…",
  longtext: "Type your answer here…",
  url: "https://",
  handles: "alice, bob",
};

/** Mirrors the text box of shadcn's Input/Textarea (border, padding, type size) so the ghost lines up with typed text. */
const GHOST_TEXT = "pointer-events-none overflow-hidden border border-transparent px-2.5 text-base md:text-sm";
/** Room for the Tab button at the right edge. */
const BADGE_ROOM = "pr-16";

function asText(answer: Answer | undefined): string {
  if (answer === undefined) return "";
  return Array.isArray(answer) ? answer.join(", ") : String(answer);
}

/**
 * Single-line input, or an auto-growing textarea for `longtext`. Enter submits; Shift+Enter adds a line in long text.
 * A suggestion shows as ghost text after what's typed (while it still matches); Tab accepts it.
 */
export function TextAnswer({
  field,
  labelledBy,
  value,
  suggestion,
  onChange,
  onSubmit,
}: {
  field: Field;
  labelledBy: string;
  value: Answer | undefined;
  suggestion?: Answer;
  onChange: (raw: string) => void;
  onSubmit: (raw: string) => void;
}) {
  const hintId = useId();
  const control = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [text, setText] = useState(asText(value));
  const long = field.type === "longtext";
  const plain = field.type === "handles" || field.type === "url";
  const nearLimit = field.max !== null && (field.type === "text" || long) && text.length > field.max * 0.8;
  const suggested = asText(suggestion);
  const rest = suggestionRest(suggested, text);

  const update = (next: string) => {
    setText(next);
    onChange(next);
  };

  const accept = () => {
    update(suggested);
    control.current?.focus();
    requestAnimationFrame(() => control.current?.setSelectionRange(suggested.length, suggested.length));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Tab" && rest && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      accept();
      return;
    }
    if (event.key !== "Enter" || (long && event.shiftKey)) return;
    event.preventDefault();
    onSubmit(text);
  };

  const shared = {
    ref: control,
    "aria-labelledby": labelledBy,
    "aria-describedby": suggested ? hintId : undefined,
    autoFocus: true,
    value: text,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update(event.target.value),
    onKeyDown,
    placeholder: rest ? undefined : PLACEHOLDERS[field.type],
  };
  const ghost = rest ? (
    <>
      <span className="invisible">{text}</span>
      <span className="text-muted-foreground/50">{rest}</span>
    </>
  ) : null;
  // Tab on a keyboard; a tap on phones, which have no Tab key. Out of the tab order and keeps focus in the field.
  const badge = rest ? (
    <Button
      type="button"
      variant="secondary"
      size="xs"
      tabIndex={-1}
      aria-label="Accept suggestion"
      onMouseDown={(event) => event.preventDefault()}
      onClick={accept}
      className="pointer-events-auto"
    >
      Tab
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-2">
      {long ? (
        // One grid cell for both, so the box grows to fit the longer of the typed text and the ghost.
        <div className="relative grid">
          <Textarea {...shared} className={cn("col-start-1 row-start-1 h-full max-h-[40dvh] min-h-28 resize-none", rest && BADGE_ROOM)} />
          {ghost ? (
            <div
              aria-hidden="true"
              className={cn(GHOST_TEXT, BADGE_ROOM, "col-start-1 row-start-1 max-h-[40dvh] min-h-28 py-2 break-words whitespace-pre-wrap")}
            >
              {ghost}
            </div>
          ) : null}
          {badge ? <span className="pointer-events-none absolute right-2.5 bottom-2.5 flex">{badge}</span> : null}
        </div>
      ) : (
        <div className="relative flex items-center">
          <Input
            {...shared}
            type={field.type === "url" ? "url" : "text"}
            inputMode={field.type === "url" ? "url" : undefined}
            autoCapitalize={plain ? "none" : undefined}
            autoCorrect={plain ? "off" : undefined}
            spellCheck={plain ? false : undefined}
            className={cn("h-10", rest && BADGE_ROOM)}
          />
          {ghost ? (
            <div aria-hidden="true" className={cn(GHOST_TEXT, BADGE_ROOM, "absolute inset-0 flex items-center whitespace-pre")}>
              <span className="truncate">{ghost}</span>
            </div>
          ) : null}
          {badge ? <span className="pointer-events-none absolute right-2.5 flex">{badge}</span> : null}
        </div>
      )}
      {suggested ? (
        <span id={hintId} className="sr-only">
          Suggestion: {suggested}. Press Tab to accept.
        </span>
      ) : null}
      {long || nearLimit ? (
        <FieldDescription className="flex items-center justify-between gap-4 text-xs">
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            {long ? (
              <>
                <KbdGroup>
                  <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd>
                </KbdGroup>
                for a new line
              </>
            ) : null}
          </span>
          {nearLimit ? (
            <span className="tabular-nums">
              {text.trim().length}/{field.max}
            </span>
          ) : null}
        </FieldDescription>
      ) : null}
    </div>
  );
}
