import { bigint, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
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
  /** Where the team sits on the day; set by an admin, shown to judges and mentors. */
  tableLabel: text("table_label"),
  /** Admin unlock after the deadline: the team can edit until then. */
  reopenedUntil: timestamp("reopened_until"),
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

/** Every admin change to someone else's data, with the reason given. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason"),
    data: jsonb("data").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("audit_log_created_idx").on(table.createdAt)],
);

/** Judge and mentor tracks; an empty list means every track. */
export const staffProfile = pgTable("staff_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  tracks: text("tracks").array().notNull().default([]),
  /** Entered by an admin, so the conflict check also covers judges who sign in by email. */
  githubLogin: text("github_login"),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/** One judge on one team in one round: the assignment and, once scored, the evaluation. */
export const evaluation = pgTable(
  "evaluation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    judgeId: text("judge_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    round: text("round", { enum: ["track", "final"] }).notNull(),
    /** Criterion id → 1–10; see `src/lib/judging/criteria.ts`. */
    scores: jsonb("scores").$type<Record<string, number>>().notNull().default({}),
    note: text("note"),
    status: text("status", { enum: ["assigned", "draft", "final"] }).notNull().default("assigned"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    finalizedAt: timestamp("finalized_at"),
  },
  (table) => [unique("evaluation_judge_submission_round").on(table.judgeId, table.submissionId, table.round), index("evaluation_submission_idx").on(table.submissionId)],
);

/** Event-wide switches (judging open, final round, results); one row per key. */
export const eventState = pgTable("event_state", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
