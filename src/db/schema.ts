import { sql } from "drizzle-orm";
import { bigint, index, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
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

/** What Backstage knows about a team's repo from GitHub, refreshed on demand. */
export interface RepoFacts {
  /** Languages by bytes of code, largest first. */
  languages: { name: string; bytes: number }[];
  /** ISO time of the last push to the default branch. */
  pushedAt: string | null;
  /** ISO times of the commits on the default branch since the event started, newest first (at most 100). */
  commits: string[];
  /** ISO time these facts were fetched. */
  fetchedAt: string;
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
  /** Repo facts fetched from GitHub for Backstage (languages, pushes, commits); null until first fetched. */
  github: jsonb("github").$type<RepoFacts>(),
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

/** A team asking for a mentor: open until a mentor claims it, then done. One open request per team at a time. */
export const helpRequest = pgTable(
  "help_request",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    requesterId: text("requester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** What they're stuck on, in their words. */
    message: text("message").notNull(),
    /** Where to find them, e.g. "by the window, table 12". */
    location: text("location"),
    status: text("status", { enum: ["open", "claimed", "done", "cancelled"] }).notNull().default("open"),
    mentorId: text("mentor_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    claimedAt: timestamp("claimed_at"),
    closedAt: timestamp("closed_at"),
  },
  (table) => [
    index("help_request_status_idx").on(table.status, table.createdAt),
    index("help_request_submission_idx").on(table.submissionId),
    // One open or claimed request per team, held by the database too, not only by the insert's own check.
    uniqueIndex("help_request_one_active_idx")
      .on(table.submissionId)
      .where(sql`${table.status} in ('open', 'claimed')`),
  ],
);

/** Staff notes on a team (mentors and admins), visible to staff who can read the team, never to the team. */
export const teamNote = pgTable(
  "team_note",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("team_note_submission_idx").on(table.submissionId, table.createdAt)],
);
