import { z } from "zod";

export const QUESTION_TYPES = ["single", "multi", "text", "longtext", "scale"] as const;

/** One screen of the submission. Optional fields are nullable, not optional, so the same schema works for OpenAI strict structured output. */
export const QuestionSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{1,39}$/),
  type: z.enum(QUESTION_TYPES),
  prompt: z.string().min(1).max(200),
  help: z.string().max(300).nullable(),
  options: z.array(z.string().min(1).max(80)).nullable(),
  min: z.number().int().nullable(),
  max: z.number().int().nullable(),
  required: z.boolean(),
});

export type Question = z.infer<typeof QuestionSchema>;

export type Answer = string | string[] | number;
