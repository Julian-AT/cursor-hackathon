# Event dashboard (`/backstage`)

Admin, judge, mentor and participant dashboard for the event on Fri Dec 18, 2026 (build ends 18:00,
event ends 21:30, ~80–100 teams). Branch `feat/dashboard`.

The shell and admin patterns follow a reference dashboard (another hackathon's, viewed read-only as admin):
- sidebar with Event / Organisation groups and a user card
- page header with a primary action
- stat cards, a release-gate checklist, to-review counters
- submissions table with a "correct" dialog that needs a reason, and unlock
- judging tabs (Ranking / Jury & assignments / Criteria)
- auto-distribution of the jury, assignments with reopen/revoke, finalists → final round, publish results

Only its admin side was visible, so the judge, mentor and participant screens are our own design.

## Done
- Plan agreed (2026-12-13).
- Infrastructure (2026-12-13):
  - Neon branch `dev` (`br-purple-hall-bhpnjchb`) off `production`. `.env.local` `DATABASE_URL` points at it;
    the production URL is kept as `DATABASE_URL_PRODUCTION` for the release migration.
  - Resend domain `mail.julianschmidt.cv` (EU, id `505fd053-cb45-4a52-8a9e-e8fa871cab02`) is verified. Its
    DNS lives in **Cloudflare**, which holds the nameservers for `julianschmidt.cv`, not Vercel.
  - `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_USER_IDS` are set in `.env.local` only.
- Slice 1, foundation:
  - Roles and permissions in `src/lib/roles.ts`, with the admin and magic-link plugins wired in
    `src/lib/auth.ts`.
  - Data access layer in `src/lib/access.ts`, Resend sender in `src/lib/email.ts`.
  - Migration `0001_auth_roles`, applied on `dev` only.
  - `/backstage` shell with sidebar and Overview, plus `/backstage/sign-in` with GitHub and email.
  - Verified in Chrome: a signed-out visit redirects to sign-in. A magic link to the dev test admin
    (`einwildesjulixn@gmail.com`, created by SQL on `dev`) was delivered and lands on the dashboard as
    Admin. An unknown email gets the same "check your inbox" reply, and Resend sent nothing.
  - The magic-link plugin moved into slice 1 from slice 3, because the DNS was ready in time.
- Slice 2, admin submissions:
  - Migration `0002_submission_admin` (`submission.table_label`, `submission.reopened_until`, `audit_log`),
    applied on `dev` only. `staff_profile` and `event_state` come with the slices that use them (3 and 5).
  - `isSubmissionOpen(reopenedUntil)` honours an admin unlock in every caller: the submit page, the three
    submit actions, and the analyze and suggest routes.
  - `/backstage/admin`: stats, to-review counters (drafts, handed in without a table, failed analyses, live
    unlocks), per-track counts, recent audit entries.
  - `/backstage/admin/submissions`: search, track and status filters in the URL, natural table order.
  - `/backstage/admin/submissions/[id]`: all answers, AI summary, AI Q&A, a correct dialog per answer (reason
    required), table label, unlock for 15/30/60/120 min (counted from the deadline, or from now once it has
    passed), and the submission's history. Each change and its audit row are written in one `db.batch`
    (neon-http has no transactions).
  - Fixed on the way: `buttonVariants` sat in a `"use client"` file, so every Server Component that called it
    crashed: the signed-out `/submit` closed screen after the deadline, and the participant card on the
    overview. It now lives in `src/components/ui/button-variants.ts`.
  - Verified in Chrome on `dev` with 32 seeded teams: filters, search, correct, unlock, table label. With the
    deadline moved into the past locally, an unlocked team could still save and a locked one saw "closed".
    A participant session calling the three admin actions directly got "Not allowed" and nothing changed.
- Slice 3, people and staff invites:
  - Migrations `0003_staff_profile` and `0004_staff_github_login`, applied on `dev` only.
  - `/backstage/admin/people`: staff (stored staff roles plus `ADMIN_USER_IDS`) or everyone, search, invite,
    edit access, send a fresh sign-in link.
  - Invite: `auth.api.createUser` with the staff roles, then `staff_profile`, then `auth.api.signInMagicLink`.
    An existing email gets "change its roles in the list instead". Each invite and access change is audited.
  - Editing uses `auth.api.setRole`. No staff role ticked stores `user`. An admin can't remove their own admin
    role (unless they're in `ADMIN_USER_IDS`).
  - Verified in Chrome: invited `delivered@resend.dev` (Resend's test inbox) as judge for Web3; it signed in by
    magic link, saw no admin nav; its direct calls to the three people actions and to Better Auth's
    `/admin/set-role` were refused. Self-demotion was refused. Judge → judge + mentor saved.
- Codex audit (`gpt-6.3-astra`, whole codebase, 2026-12-13): 4 critical, 15 important, 10 minor findings.
  The user chose to harden before judging. Fixed:
  - I1 `a00f8b3`: Better Auth limits per IP, and the venue shares one: 3 GitHub sign-ins per 10 s, then 429.
    `rateLimit.customRules` raise it. In a local production build, request 4 of 12 got 429 before; 12/12 pass after.
  - C1 `e7b31ad`: a stuck or failed repo analysis no longer blocks a hand-in. After 20 s (or at once on failure)
    the team can switch to the general fallback questions; a new `runId` makes a late AI result a no-op.
    `SUBMISSION_AI_DISABLED=1` turns the AI off for everyone (no packing, no model, fallback questions).
  - `fe33a36`: admin role narrowed to what the dashboard uses, and Better Auth's remove / impersonate /
    set-password / update-user endpoints disabled (`ADMIN_USER_IDS` bypass role checks). jsonb paths bound as
    arrays (an AI question id `null` broke every save of that answer). Numeric table-label sort (a long number
    overflowed `int` and broke the list). `Object.hasOwn` for roles. Strict access input. Invite email failure
    handled.

- Codex review of the hardening (`gpt-6.3-astra`) → `fb6c726`: GitHub sign-in and OAuth callbacks are no longer
  rate limited at all (Better Auth's in-memory window only resets after a quiet gap, so any fixed cap fills up;
  1,300 starts from one IP pass in a production build). Every Better Auth admin HTTP endpoint is off; users change
  only through the audited server actions (`auth.api` still works). `skipAnalysis` checks the repo the page shows;
  the analyze route stops if the team skipped during the GitHub lookup; a repo switch rebuilds the payload in SQL.
  Ruling: its findings #2/#3 (a stale save or finalize from a second tab landing after a repo switch) and #8
  (analysis_run bookkeeping) stay open. They need the same team in two tabs mid-request; the team sees and can fix
  the result. A revision column with conditional updates closes them.
- Slice 4, judging round 1:
  - Migration `0005_judging` (`evaluation`, `event_state`), applied on `dev` only.
  - Pure and tested: `src/lib/judging/criteria.ts` (weights, `scorePercent`, `cleanScores`), `conflict.ts`,
    `distribute.ts` (fills gaps to k, least-loaded judge, tracks, conflicts, deterministic), `ranking.ts`
    (competition ranking from final evaluations, judge calibration), `csv.ts` (formula-safe CSV).
  - Judges: `/backstage/judging` queue by table, `/backstage/judging/[id]` phone-first page with pitch, links,
    AI summary, repo Q&A, team notes, 1–10 per criterion, autosaved draft, Finalize, Reopen while open.
    Scoring needs judging open, the judge's own evaluation and no conflict (rechecked on every save).
  - Admin `/backstage/admin/judging`: Ranking per track plus calibration, Jury & assignments (open/close judging,
    distribute k per team, assign by hand with the conflict check, reopen, revoke with confirm), Criteria, CSV.
  - Verified on `dev` with 7 judges and 25 teams: distribute made 50 assignments and kept the Web3-only judge
    with GitHub login `team7-lead` off team7; manual assignment of that pair was refused. Scored and finalized at
    390 px (76.0% matches the weights). Judge → admin actions, judge → another judge's evaluation, participant →
    saveScores, and scoring while judging is closed were all refused. CSV has 50 rows; a judge gets 403.
  - Found on the way: five taps faster than a re-render kept only one score; `ScoreForm` now builds each change
    from a ref.
  - Ruling: teams with some but not all evaluations final are ranked anyway, with "Final 1/2" next to them, so
    the admin sees the live order during judging.
- Slice 5, final and results:
  - No migration: `event_state` keys `finalists`, `finalStartedAt` and `results` (the published snapshot).
  - Admin "Final & results" tab: pick finalists (fill in the top 1/2/3 per track, ties included, then tick by
    hand), start the final (every judge × every finalist minus conflicts; rerun adds what's missing), final
    ranking with CSV, publish / publish again / unpublish.
  - Publishing stores a snapshot of each track's winner(s) and the final's top three, so a score reopened later
    doesn't change what the public sees until someone publishes again. No scores leave the dashboard.
  - `/backstage/results` for every signed-in user, public `/results` (scrollable page in the site's tokens,
    "Results are coming" until published, `force-dynamic`, in the sitemap).
  - Verified on `dev`: top 1 per track picked 5 (a Business tie), the final made 35 assignments, publish showed the
    winners on `/results` signed out and on `/backstage/results` for a participant, unpublish hid them. A judge
    calling unpublish, setFinalists and startFinal got "Not allowed".
  - Found on the way: unpublishing failed because Drizzle sent JS `null` as SQL NULL into `event_state.value`;
    `setEventState` now writes JSON `null`.
- Codex review of slice 4 (`gpt-6.3-astra`): 4 critical, 10 important, 5 minor. Fixed:
  - Evaluation writes are conditional on judge, status and "judging open" inside the SQL; a write that
    matches nothing tells the judge to reload. A second device finalizing an older snapshot is refused.
  - Revoke deletes and audits the full row (scores, note, timestamps) in one CTE.
  - Equal averages tie (54+60 vs 57+57 differed in the last float bit and ranked 1 and 2).
  - Phone form: "Draft saved" only once the newest edit is acknowledged, "No connection" + Retry, a warning
    before leaving with unsaved scores, inputs frozen while finalizing, and the form locks when judging closes.
  - Distribute ignores assignments of people who are no longer judges; banned accounts aren't judges; teams
    back in draft drop out of judge queues, ranking and CSV; manual assignment respects judge tracks.
  - Admin judging page refreshes every 15 s while visible. CSV quotes semicolons and has stable ids and
    timestamps. `cleanScores` wants a plain object. Calibration copy says what the numbers can't tell.
  - Verified on `dev`: two finalizes (90% then 50%) keep the 90%; revoke leaves a full audit row and a second
    revoke is refused; a Web3-only judge can't be hand-assigned a Business team; offline autosave shows Retry
    and saves once back online; closing judging mid-scoring locks the form.
  - Ruling, not fixed: a revision column (so an old autosave can't land after finalize → admin reopen), smarter
    balancing for distribute (greedy can overload generalists when tracks sort in blocks; UUID order mixes them),
    atomic assign + audit, submissions with unknown tracks (the form only allows known tracks).

- Codex review of slice 5 and `0a0eff2` (`gpt-6.3-astra`): 2 critical, 6 important, 4 minor. Fixed:
  - Publishing needs judging closed (the cutoff), a started final, every finalist still handed in, and every
    final score in, or an explicit "Publish with scores missing".
  - Finalists are fixed once the final starts (server and picker); manual assignment is track-round only; a final
    with no eligible judge/finalist pair is refused instead of crashing.
  - A team with evaluations can't switch repo (the scores belong to the project the judges saw). Not verified in
    the browser: seed accounts have no GitHub token, which `chooseRepo` needs.
  - Final-round assignments get the same reopen/revoke table as the track round.
  - Phone form: a failed Finalize keeps unsent scores retryable and says it couldn't confirm; Retry clears the
    pending timer; leaving through the back link sends the pending draft (verified: a score tapped 100 ms before
    leaving was saved).
  - `/results` refreshes itself every 30 s for a projector.
  - Verified: publish while open, publish with 10 scores missing, and changing finalists after the start were
    refused with clear messages; "publish anyway" and unpublish were audited.
  - After an advisor pass: the publish gate also counts open track-round scores (they decide the track
    winners); "Reset the final…" (confirm step) deletes the final-round evaluations into one audit row and clears
    finalists, start time and results, so the Dec 17 rehearsal can't lock Friday's final; the score form only
    remounts when final-ness changes. Verified through the UI: a final-round evaluation scored and finalized at
    390 px (83.0%), "Publish results" refused while open and then with "11 in the track round, 9 in the final"
    missing, "Publish with scores missing" published, reset removed 35 final evaluations and unlocked the picker.
  - Ruling, not fixed: closing judging is a statement-level check, not a row-lock barrier (a finalize already
    executing can still commit right after the close; publish requiring closed judging makes this milliseconds);
    concurrent publish/unpublish by two admins is last-writer-wins.

- Codex review of `45d0994` + `72a4143` → `522d8fa`: the publish gate also counts handed-in teams and finalists
  with no judge at all (verified: "… and 1 without any judge"); leaving the score page retries any unconfirmed
  edit; the locked picker shows the saved finalists; the repo lock says the project is with the judges.
  Ruling, not fixed: two admins saving finalists and starting the final within the same moment can disagree
  (one operator runs the judging tab on Friday).

## Decided
- **Route:** the dashboard lives at `/backstage`, not `/dashboard` (user's call, 2026-12-13), and nothing public
  links to it; `/dashboard` is a plain 404. A hidden path only keeps it out of sight: every page, action and
  route still checks access. Participants have no link in either, so a participant view (slice 7) belongs in
  `/submit` or needs a deliberate link. Internal names (`components/dashboard`, this file) stay.
- **Scope for Dec 18:** judging first. Out of scope: people import, team matching, track CRUD, deadline
  editor, DE/EN, settings CMS. Tracks (`src/lib/tracks.ts`) and the deadline (`src/lib/site.ts`) stay in code.
- **Judging:** a per-track round with 2–3 judges per team, scored at the tables on phones, then a final where
  every judge scores the finalists (top N per track).
- **Criteria, in code:** Agent capability/technical 30, Usefulness/impact 25, Use of Cursor 15, Creativity 15,
  Demo & pitch 15, each on a 1–10 scale.
  `scorePercent = Σ wᵢ·sᵢ / (10·Σw) · 100`. Only finalised evaluations count.
- **Roles:** `user` (participant, default), `judge`, `mentor`, `admin` through the Better Auth admin plugin
  with `createAccessControl`.
  - Roles are comma-separated, so one user can hold several (checked in 1.7.30's `has-permission.mjs`).
  - The first admins come from `adminUserIds`, fed by env `ADMIN_USER_IDS`.
- **Staff login:** email magic link (`disableSignUp: true`) sent through Resend with plain `fetch`.
  - An invite is `auth.api.createUser({ email, name, role: [...] })` followed by `auth.api.signInMagicLink`.
    No invite table, no database hooks.
  - `sendMagicLink` only sends for existing users.
  - Fallback: GitHub sign-in, then an admin sets the role.
  - Participants keep GitHub.
- **Authorization:** a data access layer (`src/lib/auth/access.ts`) is called in every page, server action
  and route handler. No `proxy.ts`: Next 16 docs limit Proxy to optimistic checks.
- **Conflict of interest:** a judge never scores a submission whose `submitterId` is theirs, nor one where
  their GitHub login is the submitter or in `teammates`. The login comes from `staff_profile.github_login`,
  which the admin enters at invite (Better Auth's `account` stores only GitHub's numeric id), so judges who
  sign in by email are covered too.
- **Mentors:** a help queue (participants request help with a topic and table, mentors claim and resolve),
  read access to submissions, and private notes on submissions that only staff see.
- **Participants:** a slim view: overview, my submission (links to `/submit`), get help, results.
- **Results:** a public `/results` with winners only; the full ranking and scores are staff-only, and judges
  see only their own scores.
- **Style:** dark neutral greys, Onest, mono eyebrows (`src/components/submit/styles.ts`), `.dark` wrapper as
  in `SubmitShell`, Lucide icons. No accent colour.
- **No new npm dependencies.** shadcn adds: sidebar, table, tabs, dialog, alert-dialog, dropdown-menu, card,
  toggle-group. No cmdk, sonner or tanstack-table.
- **Schema, all additive:**
  - Admin plugin columns on `user` (`role`, `banned`, `ban_reason`, `ban_expires`) and on `session`
    (`impersonated_by`).
  - `staff_profile` (tracks).
  - `submission.table_label` and `submission.reopened_until`.
  - `evaluation`: assignment and score in one row, unique on (judge, submission, round).
  - `event_state` (key/value), `help_request`, `mentor_note`, `audit_log`.
- **Databases:** local work runs on a Neon `dev` branch, never on `production`. Fake data comes from an
  uncommitted scratch script.
- **Release order:** the additive migration goes to production first, then the squash-merge to `main`.
  Each step only on the user's go.

## Open
- Production check (read-only, 2026-12-13): Neon `production` holds 1 user and 1 *submitted* submission
  (`Julian-AT/medlyn`, Dec 10), with 1 of 6 migrations applied. All seed data lives on `dev` only. Delete the
  test submission before Friday or it shows up as a team, but only on the user's go.
- The emails (sign-in link, invite) load the Cursor tile from `${SITE_URL}/email/cursor-tile.png`, so the logo only
  shows once that file is deployed. Checked in Chrome light/dark at 390 and 1100 px; Gmail and Outlook not checked.
  The `EMAIL_FROM` domain must be verified in Resend before real invites go out.
- Vercel Production still needs `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_USER_IDS` before release.
- Four useless `*.mail` records sit in Vercel DNS from a first attempt; delete them in the Vercel dashboard.
- Participant gating was checked with seeded participant accounts signed in by magic link (no admin nav,
  admin pages redirect, admin and judge actions refuse). A real second GitHub account hasn't been tried; the
  role logic doesn't depend on the sign-in method.
- Judge and mentor emails, names, tracks and GitHub logins; the admin user ids for `ADMIN_USER_IDS`.
- The `/submit` done and review screens still say "until 18:00" for an unlocked team; the server accepts their
  saves until the unlock ends.
- Open audit findings, not fixed (ask before taking them on; the judging slices come first):
  - C2/C4: finalize, repo switch and the deadline check aren't atomic with their writes (two tabs, or an
    admin relock landing mid-request). Fix: revision column and conditional `UPDATE … RETURNING`.
  - C3: any GitHub user can claim any public repo as a draft and block its real team. At least an audited
    admin "release repo" action.
  - I2: timing differs for known and unknown emails (links now go only to staff, since backstage v2).
  - I4: a failed answer save can be hidden by the next successful one, so review shows unsaved text.
  - I5: switching repo after handing in silently turns the submission back into a draft.
  - I6: the analysis commit isn't the submitted commit; judges may read a summary of the noon scaffold.
  - I7/I8: suggest polling cost; analysis polling shares the serialized Server Action queue with saves.
  - I9: Repomix limits (no file-count cap); rehearse with big repos on the deployed function.
  - I10: a GitHub error while listing repos can break `/submit`.
  - I11: on small phones with the keyboard open, long questions can clip the OK button.
  - I12: concurrent admin edits can log the wrong "before" value.
  - I15: conflict check is only as good as `staff_profile.github_login` and the editable teammate list.
  - Minor: M1 pasted URL of a listed repo, M2 empty optional multi/scale sends "", M4 "until 18:00" text for
    unlocked teams, M5 closed-state edge cases, M9 event page invisible if JS fails. (M6 and M7 are fixed in
    backstage v2: the Teams search cancels its debounce, and every count links to exactly its list.)

## Backstage v2 (2026-12-13)
`docs/plans/backstage-v2.md` (approved) is built: slices A–F on `feat/dashboard`, each checked, browser-verified on
`dev` and Codex-reviewed; the per-slice rulings are in that file. In short:
- Staff-only: admin, judge, mentor and a new crew role; signed-in participants go to `/submit`; magic links only for
  staff; `/backstage/results` is gone (staff use `/results` and the admin preview).
- Calm shell: sticky header with inline meta and tabs, sections instead of cards, figures that link to their lists,
  three confirm tiers, relative event times, a freshness line, a staff notice on every page.
- Now (home for admin and crew), Teams (directory for admin, mentor, crew; mentors open a read-only detail), bulk unlock.
- Remote judging: Scoring queue with Next, two-column review page, "N left", keys 1–0, Wake Lock, "I know this team".
- Judging control room: one phase button, preflight, presence, Progress by team/judge, release, pace, Ranking with
  spread, Final stepper with pitch order and a judge × finalist matrix, track round frozen once the final starts.
- Ceremony: preview, MC sheet, staged reveal (`/backstage/reveal`), reset track round, withdraw a team, teams and
  judges CSVs, last sign-in and "judges not signed in", a briefing invite email.
- Table labels are out of the UI (the column stays). No migration was added; new state lives in `event_state`
  (`notice`, `presentJudges`, `withdrawn`, `judgingStartedAt`).
- Superseded below: the "scored at the tables on phones" judging decision, the participant view (slice 7), the
  participant help queue (slice 6) and table labels.

## Next
The release steps below still apply; add to the Dec 17 rehearsal: present judges → distribute → release a no-show →
close → finalists → pitch order → start → open final → close → preview → reveal → publish → unpublish → reset final →
reset track round, and print the MC sheet.

Slices 1–5 (the must-haves) are done on `feat/dashboard`:
`06f0ecf` foundation, `899dbce` admin submissions, `4210c78` people, `a00f8b3` + `e7b31ad` + `fe33a36` +
`fb6c726` hardening from the Codex audit, `0b57065` judging round 1, `0a0eff2` its review fixes,
`c249b5d` final and results, `45d0994` + `72a4143` + `522d8fa` its review fixes. Migrations `0002`–`0005` are applied on `dev` only.
Every slice was reviewed by Codex (`gpt-6.3-astra`) after its commit; findings and rulings are under Done.

1. **Release (each step on the user's go):**
   - Set `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_USER_IDS` in Vercel Production. Optional emergency switch:
     `SUBMISSION_AI_DISABLED=1`.
   - Confirm the host, then `db:migrate` against Neon `production` (`0001`–`0005`, all additive).
   - Squash-merge `feat/dashboard` into `main`.
   - Invite the real judges and mentors (with tracks and GitHub logins) by Dec 16–17.
   - Dress rehearsal on production on Dec 17: 2–3 test judges, two devices for one judge, a network drop,
     closing judging mid-scoring, distribute → score → final → publish → unpublish. Afterwards: "Reset the final…",
     revoke the rehearsal's track assignments, close judging, then remove the test accounts.
2. **Slice 6, mentors and help:** `help_request`, `mentor_note`, participant "Get help", mentor queue, notes on a
   team detail page. Needs a migration.
3. **Slice 7, participant view and polish:** "My submission" with table label, Overview cards per role (judge
   progress, mentor queue), the "until 18:00" text for unlocked teams.
4. Decide on the open audit findings above, in particular C3 (repo squatting) and the revision column.

Dev data on the `dev` branch: 100 seeded teams (`seed-team-0`…`99`, 83 handed in), 17 seeded judges (`seed-judge-*`),
`seed-crew`, `seed-mentor`, invited test accounts at `delivered@resend.dev`, `delivered+2@resend.dev` (judge, crew) and
`delivered+crew@resend.dev` (crew). Judging is reset (no evaluations, nothing published). The seed script
(`seed.mjs submissions 100 | judges | link <email> [path]`) lives in the session scratchpad and is not committed; sign in
for browser tests by inserting a magic-link verification row (`link`) and opening the printed URL.
