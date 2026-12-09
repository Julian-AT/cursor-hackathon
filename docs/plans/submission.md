# Submission flow (`/submit`)

Full plan: GitHub login (Better Auth), repo picker, Typeform-style fixed
questions, AI follow-up questions from a repomix pack of the repo, stored
in Neon Postgres as JSONB. Branch `feat/submission`.

## Done
- Slice 1, repomix on Vercel: `src/lib/repo-pack.ts` downloads the repo
  tarball (tar 8, regular files only, size caps) into `/tmp` and packs it
  with repomix (compress, untrusted config ignored). Verified on a
  protected preview: tree-sitter wasm, `/tmp`, and packing inside
  `after()` all work; ~1.3k-file repo -> 112k tokens in 10-16 s.
- Env: `DATABASE_URL` (Neon project `ancient-glitter-23757241`, branch
  `production`, pooled, eu-central-1), `BETTER_AUTH_SECRET`,
  `BETTER_AUTH_URL`, `OPENAI_API_KEY` in `.env.local` and Vercel
  Production (separate auth secret per environment).
- GitHub OAuth apps on Julian-AT: "Cursor Hackathon Vienna (local)"
  (callback `http://localhost:3000/api/auth/callback/github`, in
  `.env.local`) and "Cursor Hackathon Vienna" (callback
  `https://cursor.julianschmidt.cv/api/auth/callback/github`, in Vercel
  Production). Both have "Expire user access tokens" on, so slice 2 must
  confirm Better Auth's GitHub provider refreshes via `getAccessToken`.

- Slice 2: Better Auth + GitHub login on Neon (Drizzle, migration
  `drizzle/0000_init.sql`), repo picker with paste-a-link, `chooseRepo`.
- Slice 3: the form inside the site card (Tracks layout): question list
  left, one question right, 7 fixed questions, autosave per answer
  (`jsonb_set`), review, submit, resume on reload, deadline checks.
  Verified by keyboard in Chrome at desktop width.
- Slice 4: repo-specific questions. Picking a repo POSTs
  `/api/submission/analyze`, which claims the run atomically
  (`analysis.runId`), logs it in `analysis_run` (5 per user per hour),
  packs the repo at its head SHA and asks `gpt-6-luna` for 5-6 questions (agent first, then Cursor usage)
  in `after()`. The client polls `getAnalysis` every 2 s; the questions
  appear under "About your build" while the general ones are answered,
  with a "Reading your repo..." screen if the team gets there first.
  Failures, rate limits and empty or private repos get three fallback
  Cursor questions. A finished analysis is kept until the repo changes.
  Verified in Chrome: medlyn (120k tokens, ~20 s), vercel/ms (6k, <10 s),
  repo switch, waiting screen, AI answers saved.
- Repo suggestions (`f2aa19d`): picking a repo streams suggested answers
  for name, pitch, track, what and demo (`POST /api/submission/suggest`,
  NDJSON, `gpt-6-luna` with reasoning off, README + metadata + file list,
  ~2 s, ~6k input tokens). Teammates come from GitHub contributors.
  Ghost text with a Tab badge; Tab accepts or completes a typed prefix.
  Stored as `payload.suggestions` per repo; concurrent requests wait for
  the running one; a dead claim expires after 60 s.
- Arrow keys and position-based progress (`cf8b4c7`): Left/Right move
  between screens up to the first unanswered required question.

## Decided
- Neon is the database only. Neon's managed auth can't expose the
  user's GitHub token, which the repo picker needs, so auth is our own
  Better Auth with its tables in the same database.
- Previews have no login and no DB env; only Production and local.
- Token cap counts repomix's own overhead (tree + headers, ~30k on
  large repos), not just per-file tokens.

## Open
- Arrow-left in a filled text field only leaves from caret position 0.
- Suggestions are generated once per repo pick; a re-pick of the same
  repo reuses them even if the README changed since.
- Dropping the largest files first is crude (large repos lose source
  before translated docs); revisit with a code-first priority in slice 4.

- AI questions use our own typed schema, not json-render (confirmed
  again on 2026-12-08). Same Cursor-styled inputs as the fixed ones.
- /submit is a distraction-free page (user's call, 2026-12-09): no site
  nav or footer, exactly one viewport and never scrolls. A slim top bar
  holds Back and the progress bar; each question sits directly on the
  background in one 640 px column. Only the review list and the repo
  list scroll, inside themselves. Step transition is CSS, not GSAP.

- Model `gpt-6-luna` ($0.10/$0.50 per 1M tokens): compared with
  `gpt-6.1-terra` and `gpt-5.4-mini` on 3 repos, it was as specific as
  terra at a tenth of the cost; mini was more generic. About $0.012 per
  run at the 120k cap; requests use `store: false`.

## Next
Live on production since 2026-12-09 (`main`, Vercel). Verified there:
pages, metadata, sitemap and robots; unauthenticated API calls get 401;
the GitHub OAuth redirect uses the production callback and default
scopes. The one submission so far (Julian-AT/medlyn, 2026-12-09 12:22
UTC) came from a non-local address: sign-in, a 120k-token analysis in
19 s (`analysis_run` ready) and submit, which points to the analyze route
working on Vercel. Its runtime logs were not read.

Open:
- OG share images show the hero's coarser ASCII from before `9b19b9b`
  (same Cursor frame of the lockup); regenerate if it matters.
- Arrow-left, suggestion reuse and large-repo packing items above.
- The model sometimes writes three longtext questions (prompt says at most
  two); not enforced.
