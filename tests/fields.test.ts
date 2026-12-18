import { describe, expect, it } from "vitest";
import {
  answerKey,
  type Field,
  FIXED_FIELDS,
  firstIncomplete,
  formatAnswer,
  formFields,
  OTHER_MAX,
  otherAnswer,
  payloadAnswers,
  type SectionField,
  staffLabel,
  validateAnswer,
} from "@/lib/submission/fields";
import type { Question } from "@/lib/submission/question";

const field = (overrides: Partial<Field>): Field => ({
  id: "q",
  type: "text",
  prompt: "Q?",
  help: null,
  options: null,
  min: null,
  max: null,
  required: true,
  ...overrides,
});

describe("validateAnswer: text", () => {
  it("trims and accepts", () => {
    expect(validateAnswer(field({}), "  hi  ")).toEqual({ ok: true, value: "hi" });
  });

  it("requires a value for required questions, and maps empty optional answers to null", () => {
    expect(validateAnswer(field({}), "   ").ok).toBe(false);
    expect(validateAnswer(field({ required: false }), "")).toEqual({ ok: true, value: null });
  });

  it("enforces the character limit", () => {
    expect(validateAnswer(field({ max: 3 }), "abcd")).toEqual({ ok: false, error: "Keep it under 3 characters." });
  });

  it("rejects non-strings", () => {
    expect(validateAnswer(field({}), 5).ok).toBe(false);
  });
});

describe("validateAnswer: url", () => {
  const url = field({ type: "url", required: false, max: 300 });

  it("adds https:// when the scheme is missing", () => {
    expect(validateAnswer(url, "demo.vercel.app")).toEqual({ ok: true, value: "https://demo.vercel.app/" });
  });

  it("rejects other schemes and hosts without a dot", () => {
    expect(validateAnswer(url, "javascript:alert(1)").ok).toBe(false);
    expect(validateAnswer(url, "localhost:3000").ok).toBe(false);
    expect(validateAnswer(url, "not a url").ok).toBe(false);
  });
});

describe("validateAnswer: handles", () => {
  const handles = field({ type: "handles", required: false, max: 3 });

  it("splits on commas and spaces, strips @ and de-duplicates case-insensitively", () => {
    expect(validateAnswer(handles, "@alice, bob  Alice")).toEqual({ ok: true, value: ["alice", "bob"] });
  });

  it("rejects invalid usernames and too many teammates", () => {
    expect(validateAnswer(handles, "bad_name")).toEqual({ ok: false, error: `"bad_name" isn't a GitHub username.` });
    expect(validateAnswer(handles, "a b c d")).toEqual({ ok: false, error: "Up to 3 teammates." });
  });

  it("accepts an empty optional answer", () => {
    expect(validateAnswer(handles, " , ")).toEqual({ ok: true, value: null });
  });
});

describe("validateAnswer: choices and scale", () => {
  const single = field({ type: "single", options: ["A", "B"] });
  const multi = field({ type: "multi", options: ["A", "B", "C"], max: 2 });
  const scale = field({ type: "scale", min: 1, max: 5 });

  it("single accepts only listed options", () => {
    expect(validateAnswer(single, "B")).toEqual({ ok: true, value: "B" });
    expect(validateAnswer(single, "Z").ok).toBe(false);
  });

  it("multi de-duplicates and enforces the selection limit", () => {
    expect(validateAnswer(multi, ["A", "A", "C"])).toEqual({ ok: true, value: ["A", "C"] });
    expect(validateAnswer(multi, ["A", "B", "C"])).toEqual({ ok: false, error: "Pick up to 2." });
    expect(validateAnswer(multi, ["Z"]).ok).toBe(false);
    expect(validateAnswer(multi, []).ok).toBe(false);
  });

  it("scale accepts integers in range only", () => {
    expect(validateAnswer(scale, 3)).toEqual({ ok: true, value: 3 });
    expect(validateAnswer(scale, 6).ok).toBe(false);
    expect(validateAnswer(scale, 2.5).ok).toBe(false);
  });
});

describe("firstIncomplete", () => {
  const fields: SectionField[] = FIXED_FIELDS.map((f) => ({ section: "fixed", field: f }));

  it("points at the first unanswered required question", () => {
    expect(firstIncomplete(fields, {})).toBe(0);
    expect(firstIncomplete(fields, { [answerKey("fixed", "name")]: "X", [answerKey("fixed", "pitch")]: "Y" })).toBe(2);
  });

  it("skips optional questions and returns -1 when done", () => {
    const answers = { "fixed:name": "X", "fixed:pitch": "Y", "fixed:track": "Crypto challenge", "fixed:what": "Z" };
    expect(firstIncomplete(fields, answers)).toBe(-1);
  });
});

describe("formatAnswer", () => {
  it("renders handles, scales and lists", () => {
    expect(formatAnswer(field({ type: "handles" }), ["a", "b"])).toBe("@a, @b");
    expect(formatAnswer(field({ type: "scale", max: 5 }), 4)).toBe("4 of 5");
    expect(formatAnswer(field({ type: "multi" }), ["A", "C"])).toBe("A, C");
    expect(formatAnswer(field({}), undefined)).toBe("");
  });
});

describe("payloadAnswers and formFields", () => {
  it("keys fixed and AI answers apart even when ids collide", () => {
    const answers = payloadAnswers({ fixed: { name: "Fixed" }, ai: { answers: { name: "AI" } } });
    expect(answers).toEqual({ "fixed:name": "Fixed", "ai:name": "AI" });
  });

  it("puts AI questions after the fixed ones", () => {
    const ai: Question = { ...field({ id: "cursor_rules" }), type: "longtext" };
    const fields = formFields([ai]);
    expect(fields).toHaveLength(FIXED_FIELDS.length + 1);
    expect(fields.at(-1)).toEqual({ section: "ai", field: { ...ai, other: false } });
  });
});

describe("typed Other answers", () => {
  const choice = (type: "single" | "multi", other: boolean): Field => ({
    id: "tools",
    type,
    prompt: "Which tools?",
    help: null,
    options: ["Agent", "Tab"],
    min: null,
    max: type === "multi" ? 2 : null,
    required: true,
    other,
  });

  it("takes one typed answer next to the options when the field allows it", () => {
    expect(validateAnswer(choice("multi", true), ["Agent", "  our own   CLI "])).toEqual({ ok: true, value: ["Agent", "our own CLI"] });
    expect(validateAnswer(choice("single", true), "Something else")).toEqual({ ok: true, value: "Something else" });
  });

  it("rejects typed answers where there is no Other, and more than one", () => {
    expect(validateAnswer(choice("multi", false), ["Agent", "CLI"]).ok).toBe(false);
    expect(validateAnswer(choice("single", false), "CLI").ok).toBe(false);
    expect(validateAnswer(choice("multi", true), ["CLI", "Docs"]).ok).toBe(false);
  });

  it("rejects an empty or overlong typed answer and still counts it towards max", () => {
    expect(validateAnswer(choice("multi", true), ["Agent", "   "]).ok).toBe(false);
    expect(validateAnswer(choice("single", true), "x".repeat(OTHER_MAX + 1)).ok).toBe(false);
    expect(validateAnswer(choice("multi", true), ["Agent", "Tab", "CLI"]).ok).toBe(false);
  });

  it("finds the typed answer in a stored value", () => {
    expect(otherAnswer(choice("multi", true), ["Agent", "CLI"])).toBe("CLI");
    expect(otherAnswer(choice("single", true), "Tab")).toBeNull();
    expect(otherAnswer(choice("multi", false), ["CLI"])).toBeNull();
  });

  it("is offered on generated choice questions, not on the fixed track", () => {
    const generated: Question = { id: "gen", type: "multi", prompt: "Which tools?", help: null, options: ["Agent", "Tab"], min: null, max: null, required: true };
    const fields = formFields([generated]);
    expect(fields.find((entry) => entry.field.id === "track")?.field.other).toBeUndefined();
    expect(fields.find((entry) => entry.field.id === "gen")?.field.other).toBe(true);
  });
});

describe("staffLabel", () => {
  it("gives the fixed questions short staff labels", () => {
    expect(FIXED_FIELDS.map(staffLabel)).toEqual(["Name", "One-liner", "Track", "Team", "How it works", "Demo", "Notes for judges"]);
  });

  it("keeps an AI question's own prompt, even when its id matches a fixed one", () => {
    expect(staffLabel({ ...FIXED_FIELDS[0], id: "agent_loop", prompt: "How does the agent loop?" })).toBe("How does the agent loop?");
    expect(staffLabel({ ...FIXED_FIELDS[0], prompt: "Name the model?" })).toBe("Name the model?");
  });
});

describe("the demo question", () => {
  it("asks for a short video or a live URL and stays optional", () => {
    const demo = FIXED_FIELDS.find((field) => field.id === "demo");
    expect(demo?.required).toBe(false);
    expect(demo?.help).toContain("2-minute video");
  });
});
