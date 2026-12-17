import { MockLanguageModelV4 } from "ai/test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formFields, validateAnswer } from "@/lib/submission/fields";
import { FALLBACK_QUESTIONS, generateQuestions, parseQuestions, QUESTION_MODEL } from "@/lib/submission/generate";
import { QuestionSchema } from "@/lib/submission/question";

const mock = vi.hoisted(() => ({ text: "", calls: [] as unknown[] }));

vi.mock("@ai-sdk/openai", () => ({
  openai: () =>
    new MockLanguageModelV4({
      doGenerate: async (options) => {
        mock.calls.push(options);
        return {
          content: [{ type: "text", text: mock.text }],
          finishReason: { unified: "stop", raw: undefined },
          usage: {
            inputTokens: { total: 1200, noCache: 1200, cacheRead: undefined, cacheWrite: undefined },
            outputTokens: { total: 300, text: 300, reasoning: undefined },
          },
          warnings: [],
        };
      },
    }),
}));

const q = (overrides: Record<string, unknown> = {}) => ({
  id: "cursor_usage",
  type: "longtext",
  prompt: "How did you use Grok Build?",
  help: null,
  options: null,
  min: null,
  max: null,
  required: true,
  ...overrides,
});

describe("parseQuestions", () => {
  it("rejects non-arrays and fewer than three usable questions", () => {
    expect(parseQuestions(null)).toBeNull();
    expect(parseQuestions({ questions: [] })).toBeNull();
    expect(parseQuestions([q({ id: "a1" }), q({ id: "b1" }), q({ id: "c1", type: "essay" })])).toBeNull();
  });

  it("keeps at most six questions", () => {
    const raw = ["a1", "b1", "c1", "d1", "e1", "f1", "g1"].map((id) => q({ id }));
    expect(parseQuestions(raw)?.map((x) => x.id)).toEqual(["a1", "b1", "c1", "d1", "e1", "f1"]);
  });

  it("drops questions with a missing or too-long prompt, and duplicate ids", () => {
    const raw = [q({ id: "a1" }), q({ id: "a1" }), q({ id: "b1", prompt: "" }), q({ id: "c1", prompt: "x".repeat(201) }), q({ id: "d1" }), q({ id: "e1" })];
    expect(parseQuestions(raw)?.map((x) => x.id)).toEqual(["a1", "d1", "e1"]);
  });

  it("turns ids into snake_case that starts with a letter", () => {
    const parsed = parseQuestions([q({ id: "Cursor Rules!" }), q({ id: "2nd-model" }), q({ id: "__x__" })]);
    expect(parsed?.map((x) => x.id)).toEqual(["cursor_rules", "q_2nd_model", "q_x"]);
  });

  it("strips backticks and collapses whitespace in prompts and help", () => {
    const [first] = parseQuestions([q({ id: "a1", prompt: "Why  `src/index.ts`?\n", help: " See `README` " }), q({ id: "b1" }), q({ id: "c1" })]) ?? [];
    expect(first).toMatchObject({ prompt: "Why src/index.ts?", help: "See README" });
  });

  it("drops help that only says how to answer, since the form already shows that", () => {
    const parsed = parseQuestions([
      q({ id: "a1", help: "Select all that apply." }),
      q({ id: "b1", help: "Pick one." }),
      q({ id: "c1", help: "Selection here means the feature picker in app/page.tsx." }),
    ]);
    expect(parsed?.map((question) => question.help)).toEqual([null, null, "Selection here means the feature picker in app/page.tsx."]);
  });

  it("dedupes options, caps them at six, and drops choice questions with fewer than two", () => {
    const options = ["Agent", "agent", "Tab", "Plan mode", "Rules", "MCP", "Bugbot", "Background agents"];
    const parsed = parseQuestions([q({ id: "a1", type: "multi", options, max: 99 }), q({ id: "b1", type: "single", options: ["Only"] }), q({ id: "c1" }), q({ id: "d1" })]);
    expect(parsed?.map((x) => x.id)).toEqual(["a1", "c1", "d1"]);
    expect(parsed?.[0]).toMatchObject({ options: ["Agent", "Tab", "Plan mode", "Rules", "MCP", "Bugbot"], min: null, max: 6 });
  });

  it("drops the model's own Other option, since the form adds one", () => {
    const parsed = parseQuestions([q({ id: "a1", type: "multi", options: ["Agent", "Tab", "Other agents", "Other (please specify)", "Something else"] }), q({ id: "b1" }), q({ id: "c1" })]);
    expect(parsed?.[0].options).toEqual(["Agent", "Tab", "Other agents"]);
  });

  it("clears max on single-choice questions and keeps a null max on multi", () => {
    const parsed = parseQuestions([q({ id: "a1", type: "single", options: ["A", "B"], max: 2 }), q({ id: "b1", type: "multi", options: ["A", "B"] }), q({ id: "c1" })]);
    expect(parsed?.[0].max).toBeNull();
    expect(parsed?.[1].max).toBeNull();
  });

  it("fills in scale defaults and keeps labels only when there are exactly two", () => {
    const parsed = parseQuestions([
      q({ id: "a1", type: "scale", options: ["Low", "High"] }),
      q({ id: "b1", type: "scale", options: ["One"], min: 5, max: 2 }),
      q({ id: "c1" }),
    ]);
    expect(parsed?.[0]).toMatchObject({ options: ["Low", "High"], min: 1, max: 5 });
    expect(parsed?.[1]).toMatchObject({ options: null, min: 5, max: 6 });
  });

  it("keeps scale values to single digits so the number keys reach every value", () => {
    const parsed = parseQuestions([q({ id: "a1", type: "scale", min: 0, max: 10 }), q({ id: "b1", type: "scale", min: 9, max: 12 }), q({ id: "c1" })]);
    expect(parsed?.map((x) => [x.min, x.max])).toEqual([
      [0, 9],
      [8, 9],
      [null, 1000],
    ]);
  });

  it("gives text questions a character limit inside sane bounds and no options", () => {
    const parsed = parseQuestions([q({ id: "a1", type: "text", options: ["x", "y"] }), q({ id: "b1", type: "longtext", max: 99_999 }), q({ id: "c1", type: "text", max: 3 })]);
    expect(parsed?.map((x) => [x.options, x.max])).toEqual([
      [null, 300],
      [null, 2000],
      [null, 20],
    ]);
  });

  it("allows at most one optional question", () => {
    const parsed = parseQuestions([q({ id: "a1", required: false }), q({ id: "b1", required: false }), q({ id: "c1", required: "no" })]);
    expect(parsed?.map((x) => x.required)).toEqual([false, true, true]);
  });

  it("only returns questions that pass the shared schema", () => {
    const parsed = parseQuestions([q({ id: "a1", type: "scale" }), q({ id: "b1", type: "multi", options: ["A", "B", "C"] }), q({ id: "c1", type: "text" })]);
    for (const question of parsed ?? []) expect(QuestionSchema.safeParse(question).success).toBe(true);
  });
});

describe("FALLBACK_QUESTIONS", () => {
  it("is a valid question set on its own", () => {
    expect(parseQuestions(FALLBACK_QUESTIONS)).toEqual(FALLBACK_QUESTIONS);
  });

  it("accepts plausible answers through the form's own validator", () => {
    const answers: Record<string, unknown> = {
      agent_autonomy: "A webhook starts it; it triages the ticket and drafts a reply a person approves.",
      agent_reach: ["External APIs", "A database"],
      cursor_features: ["Agent", "Plan mode", "MCP servers"], agent_share: 4, cursor_moment: "Agent wrote the parser." };
    const fields = formFields(FALLBACK_QUESTIONS).filter((entry) => entry.section === "ai");
    expect(fields).toHaveLength(FALLBACK_QUESTIONS.length);
    for (const { field } of fields) expect(validateAnswer(field, answers[field.id]).ok).toBe(true);
  });
});

describe("generateQuestions", () => {
  beforeEach(() => {
    mock.calls = [];
  });

  it("returns cleaned questions, the summary, the model and token usage", async () => {
    mock.text = JSON.stringify({
      summary: "  A weather   bot. ",
      questions: [q({ id: "a1" }), q({ id: "b1", type: "single", options: ["Agent", "Tab"] }), q({ id: "c1", type: "scale", options: ["Low", "High"], min: 1, max: 5 })],
    });
    const result = await generateQuestions("<file>code</file>", "team/bot");
    expect(result).toMatchObject({ summary: "A weather bot.", model: QUESTION_MODEL, inputTokens: 1200, outputTokens: 300 });
    expect(result.questions.map((x) => x.id)).toEqual(["a1", "b1", "c1"]);
    expect(JSON.stringify(mock.calls[0])).toContain("team/bot");
  });

  it("throws when the model returns too few usable questions", async () => {
    mock.text = JSON.stringify({ summary: "x", questions: [q({ id: "a1" })] });
    await expect(generateQuestions("code", "team/bot")).rejects.toThrow(/fewer than 3 usable questions/);
  });

  it("throws when the model output is not valid JSON", async () => {
    mock.text = "not json";
    await expect(generateQuestions("code", "team/bot")).rejects.toThrow();
  });
});
