import { bigint, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Answer, Question } from "@/lib/submission/question";
import type { StoredSuggestions } from "@/lib/submission/suggestions";
import { user } from "./auth-schema";

export * from "./auth-schema";

export interface SubmissionPayload {
  version: 1;
  fixed: Record<string, Answer>;
  ai: { questions: Question[]; answers: Record<string, Answer> };
  /** Suggested answers for the fixed questions, written from the repo. Not part of the submission itself. */
  suggestions?: StoredSuggestions;
}

export interface Analysis {
  status: "running" | "ready" | "failed";
  /** Matches `analysis_run.id`; a finished run only writes back if it is still the current one. */
  runId: string;
  commitSha: string;
  startedAt: string;
  tokens?: number;
  model?: string;
  summary?: string;
  questions?: Question[];
  error?: string;
}

export const EMPTY_PAYLOAD: SubmissionPayload = { version: 1, fixed: {}, ai: { questions: [], answers: {} } };

/** One per team: unique per repo and per submitter. Questions are stored next to their answers in `payload`. */
export const submission = pgTable("submission", {
  id: uuid("id").primaryKey().defaultRandom(),
  repoId: bigint("repo_id", { mode: "number" }).notNull().unique(),
  repoFullName: text("repo_full_name").notNull(),
  submitterId: text("submitter_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  submitterLogin: text("submitter_login").notNull(),
  status: text("status", { enum: ["draft", "submitted"] }).notNull().default("draft"),
  payload: jsonb("payload").$type<SubmissionPayload>().notNull().default(EMPTY_PAYLOAD),
  analysis: jsonb("analysis").$type<Analysis>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  submittedAt: timestamp("submitted_at"),
});

/** Every repo analysis started; backs the per-user rate limit and shows token spend. */
export const analysisRun = pgTable(
  "analysis_run",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    repoFullName: text("repo_full_name").notNull(),
    commitSha: text("commit_sha").notNull(),
    status: text("status", { enum: ["running", "ready", "failed"] }).notNull(),
    tokens: integer("tokens"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    finishedAt: timestamp("finished_at"),
  },
  (table) => [index("analysis_run_user_started_idx").on(table.userId, table.startedAt)],
);
