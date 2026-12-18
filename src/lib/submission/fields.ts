import { TRACK_TITLES } from "@/lib/tracks";
import type { Answer, Question } from "./question";

/** Fixed questions can use two extra input types the AI never generates. */
export type FieldType = Question["type"] | "handles" | "url";

/**
 * One screen of the form. `max` is the character limit for text types, the most selections for `multi`
 * and `handles`, and the top of the range for `scale` (with `min` as the bottom).
 */
export interface Field extends Omit<Question, "type"> {
  type: FieldType;
  /** Choice questions only: an "Other" card that takes one typed answer next to the options. */
  other?: boolean;
}

/** Longest typed "Other" answer. */
export const OTHER_MAX = 200;

/** The typed "Other" answer stored with a choice: the one value that isn't one of the options. */
export function otherAnswer(field: Field, value: Answer | undefined): string | null {
  if (!field.other) return null;
  const values = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return values.find((item) => !field.options?.includes(item)) ?? null;
}

/** A typed "Other" answer, trimmed, or null when it's empty or too long. */
function cleanOther(raw: string): string | null {
  const text = raw.replace(/\s+/g, " ").trim();
  return text && text.length <= OTHER_MAX ? text : null;
}

export type Section = "fixed" | "ai";

export interface SectionField {
  section: Section;
  field: Field;
}

export type Answers = Record<string, Answer>;

const base = { help: null, options: null, min: null, max: null } as const;

export const FIXED_FIELDS: readonly Field[] = [
  { ...base, id: "name", type: "text", prompt: "What's your project called?", max: 60, required: true },
  {
    ...base,
    id: "pitch",
    type: "text",
    prompt: "Describe it in one line.",
    help: "The first sentence a judge reads about your project.",
    max: 140,
    required: true,
  },
  {
    ...base,
    id: "track",
    type: "single",
    prompt: "Which challenge are you taking on?",
    help: "Every project competes for 1st place. Pick Open if you take on none of the sponsor challenges.",
    options: [...TRACK_TITLES],
    required: true,
  },
  {
    ...base,
    id: "teammates",
    type: "handles",
    prompt: "Who built it with you?",
    help: "Your teammates' GitHub usernames, up to 3. Leave it empty if you built it solo.",
    max: 3,
    required: false,
  },
  {
    ...base,
    id: "what",
    type: "longtext",
    prompt: "What does it do, and how does it work?",
    help: "A few sentences is plenty.",
    max: 1000,
    required: true,
  },
  {
    ...base,
    id: "demo",
    type: "url",
    prompt: "Where can we see it?",
    help: "A 2-minute video (Loom or YouTube) or a live URL. Judges score remotely, so this is what they see of your demo.",
    max: 300,
    required: false,
  },
  {
    ...base,
    id: "notes",
    type: "longtext",
    prompt: "Anything else the judges should know?",
    help: "Optional.",
    max: 1000,
    required: false,
  },
];

const STAFF_LABELS: Record<string, string> = {
  name: "Name",
  pitch: "One-liner",
  track: "Track",
  teammates: "Team",
  what: "How it works",
  demo: "Demo",
  notes: "Notes for judges",
};

/** Short labels for staff screens; the fixed questions are written to the team ("What's your project called?"). */
export function staffLabel(field: Field): string {
  return FIXED_FIELDS.includes(field) && Object.hasOwn(STAFF_LABELS, field.id) ? STAFF_LABELS[field.id] : field.prompt;
}

/** Answers are keyed by section too, so an AI question id can never overwrite a fixed answer. */
export function answerKey(section: Section, id: string): string {
  return `${section}:${id}`;
}

export type Validation = { ok: true; value: Answer | null } | { ok: false; error: string };

const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const REQUIRED = "Please answer this one.";

function validateText(field: Field, raw: unknown): Validation {
  if (typeof raw !== "string") return { ok: false, error: REQUIRED };
  const value = raw.trim();
  if (!value) return field.required ? { ok: false, error: REQUIRED } : { ok: true, value: null };
  if (field.max !== null && value.length > field.max) return { ok: false, error: `Keep it under ${field.max} characters.` };
  return { ok: true, value };
}

function validateUrl(field: Field, raw: unknown): Validation {
  const text = validateText(field, raw);
  if (!text.ok || text.value === null) return text;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(String(text.value)) ? String(text.value) : `https://${text.value}`;
  const url = URL.canParse(candidate) ? new URL(candidate) : null;
  if (url && (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") && (field.max === null || url.href.length <= field.max)) {
    return { ok: true, value: url.href };
  }
  return { ok: false, error: "That doesn't look like a link. Try https://…" };
}

function validateHandles(field: Field, raw: unknown): Validation {
  const parts = typeof raw === "string" ? raw.split(/[\s,]+/) : Array.isArray(raw) ? raw : null;
  if (!parts || parts.some((part) => typeof part !== "string")) return { ok: false, error: REQUIRED };
  const handles: string[] = [];
  for (const part of parts as string[]) {
    const handle = part.trim().replace(/^@/, "");
    if (!handle) continue;
    if (!GITHUB_LOGIN.test(handle)) return { ok: false, error: `"${handle}" isn't a GitHub username.` };
    if (!handles.some((h) => h.toLowerCase() === handle.toLowerCase())) handles.push(handle);
  }
  if (!handles.length) return field.required ? { ok: false, error: REQUIRED } : { ok: true, value: null };
  if (field.max !== null && handles.length > field.max) return { ok: false, error: `Up to ${field.max} teammates.` };
  return { ok: true, value: handles };
}

function validateSingle(field: Field, raw: unknown): Validation {
  if (raw === null || raw === "") return field.required ? { ok: false, error: REQUIRED } : { ok: true, value: null };
  if (typeof raw !== "string") return { ok: false, error: "Pick one of the options." };
  if (field.options?.includes(raw)) return { ok: true, value: raw };
  if (!field.other) return { ok: false, error: "Pick one of the options." };
  const other = cleanOther(raw);
  return other ? { ok: true, value: other } : { ok: false, error: `Type your answer, up to ${OTHER_MAX} characters.` };
}

function validateMulti(field: Field, raw: unknown): Validation {
  if (!Array.isArray(raw) || raw.some((item) => typeof item !== "string")) return { ok: false, error: "Pick from the options." };
  const custom = (raw as string[]).filter((item) => !field.options?.includes(item));
  if (custom.length && (!field.other || custom.length > 1)) return { ok: false, error: "Pick from the options." };
  const other = custom.length ? cleanOther(custom[0]) : null;
  if (custom.length && !other) return { ok: false, error: `Type your answer, up to ${OTHER_MAX} characters.` };
  const picked = [...new Set([...(raw as string[]).filter((item) => field.options?.includes(item)), ...(other ? [other] : [])])];
  if (!picked.length) return field.required ? { ok: false, error: "Pick at least one." } : { ok: true, value: null };
  if (field.max !== null && picked.length > field.max) return { ok: false, error: `Pick up to ${field.max}.` };
  return { ok: true, value: picked };
}

function validateScale(field: Field, raw: unknown): Validation {
  if (raw === null) return field.required ? { ok: false, error: REQUIRED } : { ok: true, value: null };
  const [min, max] = scaleRange(field);
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < min || raw > max) {
    return { ok: false, error: `Pick a number from ${min} to ${max}.` };
  }
  return { ok: true, value: raw };
}

export function scaleRange(field: Field): [number, number] {
  return [field.min ?? 1, field.max ?? 5];
}

/** Checks and normalises one answer; `value: null` means an optional question left empty. Runs on client and server. */
export function validateAnswer(field: Field, raw: unknown): Validation {
  switch (field.type) {
    case "text":
    case "longtext":
      return validateText(field, raw);
    case "url":
      return validateUrl(field, raw);
    case "handles":
      return validateHandles(field, raw);
    case "single":
      return validateSingle(field, raw);
    case "multi":
      return validateMulti(field, raw);
    case "scale":
      return validateScale(field, raw);
  }
}

/** Index of the first required field without an answer, or -1 when everything required is answered. */
export function firstIncomplete(fields: readonly SectionField[], answers: Answers): number {
  return fields.findIndex(({ section, field }) => field.required && answers[answerKey(section, field.id)] === undefined);
}

/** One-line rendering of an answer for the review screen. */
export function formatAnswer(field: Field, value: Answer | undefined): string {
  if (value === undefined) return "";
  if (field.type === "handles" && Array.isArray(value)) return value.map((handle) => `@${handle}`).join(", ");
  if (field.type === "scale" && typeof value === "number") return `${value} of ${scaleRange(field)[1]}`;
  return Array.isArray(value) ? value.join(", ") : String(value);
}

/** The form in order: the fixed questions, then the AI questions for this repo. */
export function formFields(aiQuestions: readonly Question[]): SectionField[] {
  return [
    ...FIXED_FIELDS.map((field) => ({ section: "fixed" as const, field })),
    // Generated choices can't foresee every answer, so they take a typed "Other"; the fixed track list is closed.
    ...aiQuestions.map((field) => ({ section: "ai" as const, field: { ...field, other: field.type === "single" || field.type === "multi" } })),
  ];
}

/** Flattens the stored payload into one record keyed by `answerKey`. */
export function payloadAnswers(payload: { fixed: Record<string, Answer>; ai: { answers: Record<string, Answer> } }): Answers {
  const answers: Answers = {};
  for (const [id, value] of Object.entries(payload.fixed)) answers[answerKey("fixed", id)] = value;
  for (const [id, value] of Object.entries(payload.ai.answers)) answers[answerKey("ai", id)] = value;
  return answers;
}
