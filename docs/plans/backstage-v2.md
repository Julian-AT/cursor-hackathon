# Backstage: a clean, staff-only tool for Dec 18

**Status (2026-12-13, end of day):** slices A–F are built on `feat/dashboard` (`4a56fd4`, `7b56c10`, `b6d30f5`,
`4ee099c`, `bfab588`, `6f737c8`, plus review fixes after them), each verified with `npm run check` and in Chrome on the
Neon dev branch, and each reviewed by Codex (`gpt-6.3-astra`); findings were fixed in the next slice or ruled below.
Nothing is released: no production migration is needed (no schema change), but `main` and Vercel are untouched.
"If time remains" items are not built. See "Progress and rulings" at the end and "Next" in `docs/plans/dashboard.md`.
The council reports this plan is built from are in `docs/plans/backstage-council/`.

## Context
The staff dashboard at `/backstage` (branch `feat/dashboard`, slices 1–5 done and Codex-reviewed) works, but the
organiser finds it "very AI, not clean, messy". It should become a utility **only for the team**. Five days remain:
the event is Fri Dec 18 with 300+ builders and ~80–100 teams, and the rehearsal is Dec 17.

A council reviewed the code and screenshots: Fable (event operations), Opus (design/IA) and Codex `gpt-6.3-astra`
(engineering). All three agree on the diagnosis:
- The structure was copied from a generic admin template, not built around the tasks of Dec 18.
- Symptoms: cards everywhere, stat-card grids, a mono eyebrow on every block, a helper sentence under every heading,
  badges for the normal state, repeated row actions, and two competing overview pages.
- Nothing tells a staff member what needs doing *now*.

**Decisions from the organiser (this session)**
- No participants in backstage at all.
- No physical tables, and open seating with no zones.
- **Track round is remote:** judges score from the submission, repo, AI summary and demo, without meeting the
  team. **Only finalists pitch live.**
- **2 judges per team.**
- **Add a Crew role** for volunteers.
- **Staged reveal** at the ceremony, run from backstage.

Outcome: a calm, dense tool where every role lands on its own work. The day runs on one visible phase
(Build → Judging → Final → Ceremony). Consequential actions are hard to misunderstand.

## Design rules (applied to every screen)
1. **Lines, not boxes.**
   - A section is a 14 px medium heading with muted inline meta and a right-aligned action, then content.
   - Use hairlines, not cards. Cards only for dialogs and the judge's project panel.
2. **The normal state is silent.** No badge for "Handed in", "Final" or "Admin". Weight, or the existing
   `destructive` red, only for exceptions: failed analysis, conflict, offline, a blocked step.
3. **Every number is a link** to exactly the list it counts, and carries a denominator ("38/49"). A number that
   leads nowhere goes.
4. **Labels, not sentences.**
   - No page subtitles or helper paragraphs.
   - At most one line before an irreversible action, in its confirm dialog.
   - Staff vocabulary: Team, Score, Judge.
5. **Density.**
   - Desktop: 40 px rows, 13 px table text, 20 px titles.
   - Phone: 48 px targets, 16 px text.
   - Relative, event-local times ("18:04", "3 min ago", "12 min left").
6. **One global phase**, visible on every admin screen and changed in one place behind a confirm dialog.
7. **Feedback inline,** next to the control. No toasts, no shimmer skeletons, motion ≤150 ms.

## Roles and information architecture
| Role | Lands on | Sees | Never sees |
|---|---|---|---|
| Admin (1 judging operator + backup + desk) | **Now** | everything | — |
| Judge | **Scoring** (own queue), no sidebar on phones | own queue, team review page, own scores | others' scores, ranking, people, audit |
| Mentor | **Teams** (read-only directory) | team directory and team detail without scores | scores, ranking, unpublished results, emails |
| Crew (new, code-only role) | **Now** (read-only crew view) | Now (notice, phase, countdown), Teams directory, team submission status | scores, ranking, publishing, people, unlock, correct |
| Signed-in non-staff | redirected to `/submit` | — | all of backstage |

**Nav for admins:** flat, no group labels: Now · Teams · Judging · People, plus Scoring if the admin is also a
judge. **Judging tabs:** Progress · Ranking · Final.

**Removed:**
- The participant branch of the Overview, "Your submission" nav, `/backstage/results` (the Final step links a
  private preview instead), the Criteria tab (becomes a weights note), "Recent changes" on the home page (moves to
  an Activity page), the `/backstage/admin` page (merged into Now), and the StatCard grids.
- **Table labels everywhere:** the column stays in the DB, unused. Lists sort by track, then name.

## Work plan, in order (one verified commit per slice, Codex review per checkpoint)

### Slice A: staff-only foundation (Dec 14, morning)
- `src/lib/roles.ts`:
  - add `crew` (team read, notice read);
  - `STAFF_ROLES` + `isStaff()` as the single source; drop `help:["request"]` from `user`;
  - one label map.
- `src/lib/access.ts`:
  - `requireStaff()` / `assertStaff()`: a signed-in non-staff user is redirected to `/submit`, without loops;
  - resolve `ADMIN_USER_IDS` first;
  - the layout and every page, action and route go through it.
- `src/lib/auth.ts` `sendMagicLink`: send only to effective staff (incl. env admins), not to any existing account.
  `resendLink` checks eligibility too.
- Sign-in:
  - email first; GitHub as a secondary "Use GitHub instead" link (staff fallback);
  - copy: "Backstage is for organisers, judges, mentors and crew";
  - magic-link email copy says "Backstage".
- People: "Everyone" tab → account search (to promote an existing GitHub account); invite/edit gains Crew.
- Remove participant code paths in `src/app/backstage/(app)/page.tsx` and `src/components/dashboard/AppSidebar.tsx`.
- Tests: `tests/roles.test.ts` (staff membership, crew, unknown roles, env admins).
- Browser: a participant session hitting every `/backstage` route and action is refused.

### Slice B: shell and design system (Dec 14)
- Rebuild `PageHeader` (`src/components/dashboard/PageHeader.tsx`):
  - sticky 56 px bar with title, inline `meta`, a `tabs` slot (underline tabs) and `actions`;
  - drop `description`.
- New shared primitives in `src/components/dashboard/`:
  - `Section` (replaces three local copies);
  - `Figures` (inline value/label pairs, each a link; delete `StatCard.tsx`);
  - `EmptyLine`; `StatusDots` (● final / ◐ draft / ○ to score);
  - `RelativeTime` (from `src/lib/vienna-time.ts`);
  - `Freshness` ("Updated 12 s ago" plus manual refresh, wrapping the existing `AutoRefresh`).
- Sidebar: 13 rem; "Backstage" header with a phase line; no group labels; icon-only sign-out.
- Confirm tiers:
  - reversible: none;
  - local destructive: inline two-step, auto-reverting;
  - phase/global: Dialog with a one-sentence consequence.
  - Merge `ActionButton`/`ConfirmActionButton` into these.
- `shadcn add` only `dropdown-menu`, `popover` and `alert-dialog`. These are generated files, not npm deps; follow
  the `cn` pitfall.
- Copy pass: delete all subtitles and helper paragraphs; rewrite the strings the design review listed.
- Staff labels for the fixed answers ("Name", "One-liner", "Team", "How it works", "Demo", "Notes for judges") via a
  label map next to `FIXED_FIELDS` in `src/lib/submission/fields.ts`.

### Slice C: Now page and Teams (Dec 14–15)
- **Now** (`/backstage`, replaces Overview + Admin):
  - phase strip with countdown (from `SUBMISSION_DEADLINE` + `event_state`);
  - staff notice (new `event_state` key `notice`, shown on every page incl. Scoring);
  - one figures line: handed in · drafts · scores done · teams fully judged;
  - **Needs attention** (zero rows hidden, each an exact filtered link):
    - drafts with completeness after 17:00;
    - failed analyses;
    - active unlocks with minutes left;
    - teams with fewer than 2 judges;
    - judges idle more than 20 min while judging is open;
    - scores far apart;
  - per-track table; auto-refresh every 15 s with `Freshness`. The crew view hides admin-only rows.
- **Teams** (rename of Submissions):
  - toolbar with segmented status (All · Handed in · Draft · Needs attention) and short track names (add
    `TRACK_SHORT` in `src/lib/tracks.ts`);
  - one-line rows: Project + repo, Track, Judges (dots), Flags, Updated;
  - filter params `flag=analysis-failed|unlocked|unjudged` so the counts match (fixes audit M7).
- **Team detail:**
  - header "Name · Track · @lead";
  - answers as a `dl` with staff labels;
  - **Judging block** (assigned judges, dot, score, Reopen/Revoke, for admins);
  - unlock as a segmented control with "N min left";
  - AI summary and Q&A as disclosures; history as one-liners.
  - Mentor and crew see a read-only version with no scores, unlock or correct.
- **Bulk unlock** (admin): all drafts or everyone, 10/15/30 min, reason required, audited. It's the only deadline
  extension that needs no redeploy.

### Slice D: remote judging, the judge side (Dec 15)
- **Scoring home** (`/backstage/judging`):
  - judges land here; no sidebar on small screens;
  - "Scoring · 4 of 12" with a progress bar;
  - **Next** team on top, done collapsed, final round on top once it exists;
  - auto-refresh every 20–30 s plus on refocus, with a state line ("Judging closed", "Final started: 6 teams").
- **Review page** (`/backstage/judging/[id]`), responsive. Remote means laptops as well as phones:
  - two columns on desktop: project panel on the left (one-liner, what it does, demo link, repo link, AI
    summary, repo Q&A, notes), score panel on the right and sticky;
  - one column on a phone with a compact sticky header;
  - demo and repo open in a new tab, with no embeds.
- `ScoreForm`:
  - echo the chosen value per criterion;
  - Finalize shows "N left" and scrolls to the gap instead of being disabled;
  - after Finalize, "Next team →";
  - keyboard 1–0 per focused criterion on desktop;
  - Wake Lock on phones.
  - Keep the existing save-state machine (race-fixed); no logic change.
- **"I know this team"** (recusal): a reason is required. It revokes via the existing CTE and goes into audit, and
  Progress shows the team as short of judges.

### Slice E: remote judging, the admin side (Dec 15–16)
- **Phase control** in the Judging header, one primary button for the next step, each behind a confirm Dialog:
  Open judging → Close judging → Start final → Open final scoring → Close final.
  - Fixes the council's bug: "Start final" says "Final open" but doesn't open scoring.
- **Preflight** before opening:
  - judges present and their capacity against 2 × handed-in teams;
  - judges without a GitHub login (conflicts can't be checked);
  - teams without a track.
- **Judge presence:** an `event_state` list of judges checked in at the briefing. Distribute uses only present judges.
- **Progress tab:**
  - **by team:** judge chips with dot and score, and a popover with Reopen/Revoke;
  - **by judge:** done/assigned, last activity, average vs all, spread. This absorbs calibration.
  - **Release open evaluations** of a judge, then Distribute again: the no-show fix.
  - Pace: projected finish vs 20:00.
- **Ranking tab:**
  - per track, no cards; dots for done/assigned;
  - **Spread** column flags teams whose two scores differ by >20 points ("add a judge");
  - not-fully-scored ranks dimmed; weights note replaces the Criteria tab.
- **Freeze the track round** when the final starts: scoring writes check the round.
- **Final tab as a stepper:**
  1. **Finalists:** picker; warns about teams not fully scored. Reuse `topPerTrack()` from `src/lib/judging/results.ts`.
  2. **Pitch order:** reorder finalists; the judges' final queue and the MC sheet follow it.
  3. **Start final.**
  4. **Final scoring** as a judge × finalist matrix with missing cells.
  5. **Final ranking.**
  6. **Publish.**
- Refactor `src/app/backstage/(app)/admin/judging/page.tsx` (416 lines) into tab components (`RankingTable`,
  `ProgressByTeam`, `ProgressByJudge`, `FinalStepper`). Move logic (readiness, coverage, pace) into pure, tested
  `src/lib/judging/progress.ts` and `publication.ts`.

### Slice F: ceremony and safety nets (Dec 16)
- **Private preview** of exactly what will publish, using `ResultsView`.
- **MC sheet** (print CSS): pitch order, names, one-liners, members.
- **Staged reveal** (`/backstage/reveal`, admin):
  - full screen; arrow keys reveal track winners, then 3rd, 2nd and 1st;
  - "Publish to /results" at the end;
  - the public `/results` stays "coming" until then.
- **Reset track round** (bulk revoke into one audit row, like `resetFinal`) and **withdraw a team from judging**
  (`event_state` list, audited), for rehearsal cleanup and duplicate entries.
- **Exports:** teams CSV (members, repo, demo, track, submitter email) and judges/progress CSV, alongside the
  existing evaluations CSV. Use them as snapshots at 18:05 / 19:05 / 19:50.
- **People readiness:**
  - last sign-in per staff member (from `session`), with a filter "judges not signed in";
  - the invite email briefs role, time and place, and asks staff to "sign in on the device you'll score with";
  - paste-many invites if time allows.

### If time remains (Dec 16 evening)
- ⌘K jump to team, built from the existing `Dialog` + `Combobox`.
- `/` focuses search; `j`/`k` move between rows.
- Activity page with search.
- Run-of-show card for crew/mentors: schedule, Wi-Fi, contacts. Content stored in `event_state`, not in the repo.

### Cut for this event
- Check-in (Luma handles it).
- Table map, tables, zones.
- Participant help intake and the mentor help queue (slice 6); mentors use the directory.
- Email broadcasts and staff chat.
- Judge-adjusted ranking: show spread and calibration instead.
- Offline draft persistence. The current retry stays; one scoring device per judge.

## Decisions (made by the organiser, 2026-12-13)
1. **Demo stays optional in `/submit`, strongly nudged.** The help text asks for a 2-minute video (Loom/YouTube) or a
   live URL; judges see a clear "No demo" when it's missing.
2. **A tie at rank 1 in a track means co-winners**, as before.
3. **A track winner can also place in the overall top 3**, as before.

## Critical files
- Access and roles: `src/lib/roles.ts`, `src/lib/access.ts`, `src/lib/auth.ts`, `src/lib/admin/people.ts`.
- Shell: `src/app/backstage/(app)/layout.tsx`, `src/components/dashboard/{AppSidebar,PageHeader}.tsx`, new shared
  primitives.
- Pages: `src/app/backstage/(app)/page.tsx` (Now), `admin/submissions/**` (Teams), `admin/judging/**`,
  `judging/**`, `admin/people/**`, new `reveal/`.
- Domain: `src/lib/judging/{queries,distribute,ranking,results}.ts`, new `progress.ts` and `publication.ts`;
  `src/lib/event-state.ts` (new keys: `notice`, `presentJudges`, `withdrawn`, phase flags); `src/lib/tracks.ts`.
- Reuse: `distribute()`, `rank()`, `rankByTrack()`, `calibration()`, `topPerTrack()`, `buildResults()`,
  `ResultsView`, `AutoRefresh`, the revoke/reset CTE pattern, `jsonbPath()`, `formatVienna()`.
- **No migration** is needed: everything new lives in `event_state` keys or code-defined roles. The table-label
  column stays unused.

## Verification
- Per slice: `npm run check` (lint, typecheck, vitest, build), then a Codex `gpt-6.3-astra` review of the slice
  commit, findings triaged and fixed or ruled.
- Unit tests: staff membership/crew/env admins, progress/coverage/pace, publication readiness, presence-aware
  distribute, freeze rule, reveal order, CSV exports.
- Browser on the dev branch (Chrome DevTools MCP):
  - participant, crew, mentor and judge sessions against every route and action (wrong role → refused);
  - a judge reviewing and scoring on desktop and at 390 px, with "Next team";
  - admin phase control end to end: preflight → open → distribute (present judges only) → progress → release a
    no-show → close → finalists → pitch order → start final → final scoring → preview → staged reveal → publish
    → unpublish → reset track round;
  - bulk unlock;
  - Needs-attention counts match their filtered lists.
- A seed at realistic scale (100 teams, 17 judges) in the session scratchpad, not committed.
- Update `docs/plans/dashboard.md` per slice; the participant-facing slice 7 and the help queue are superseded.

## Progress and rulings (implementation, from 2026-12-13)
Dev data: the scratchpad seed (`seed.mjs submissions 100 | judges | link <email>`) gives 100 teams (`seed-team-*`), 17 judges
(`seed-judge-*`, 9 for all tracks, 2 per track; `seed-judge-5` sits on team 5 as `mate5a`; every 6th has no GitHub login),
`seed-crew` and `seed-mentor`. Not committed.

### Slice A: staff-only foundation
- Rulings:
  - New permission `team:["read"]` (the directory: names, tracks, repos, status) for mentor, crew and admin; `submission:["read"]`
    (full answers) stays mentor + admin. Judges lose `submission:["read"]`: they reach their teams only through their own
    evaluations. `notice:["read"]` for every staff role, `notice:["write"]` admin only.
  - `homeFor()`: a judge without admin or crew lands on Scoring; mentors land on the home page until Teams opens to them
    (Slice C). A staff member lacking a page's permission goes to their home, which every staff role can open (no loops).
  - `/backstage/results` is deleted now (404 for old bookmarks); staff use public `/results`, the private preview comes in F.
  - People "Find account" needs a query and shows at most 20 accounts. Unknown role names in `user.role` don't count as staff.
  - `resendLink` refuses accounts without a staff role ("Give this account a staff role first."), since the magic link
    would silently not go out.
  - Commits carry no AI co-author trailer (the user's AGENTS.md overrides the harness default).
- Codex review of Slice A (`4a56fd4`): 1 important, 3 minor, all fixed in the Slice B commit:
  - A failed magic-link delivery no longer reveals staff membership: a public request (it carries a `Request`) gets the
    usual reply and the failure is logged; the invite and resend actions (server calls, no `Request`) still report it.
  - The People search no longer promises GitHub handles (only the admin-entered login is searchable).
  - "Now" shows only for roles whose home it is (a judge + mentor no longer gets a nav item that redirects away).
  - The access test asserts that the export route was found and adds positive controls (admin, env admin and judge get
    past the gate and are stopped by the mocked db); banned and unknown-role route cases.

### Slice B: shell and design system
- Done: sticky `PageHeader` (title, inline `meta`, underline `tabs`, `actions`) and `PageBody`; `Section`, `Figures`,
  `EmptyLine`, `StatusDots`/`Dot`, `RelativeTime`, `Freshness`; `Actions.tsx` with the three confirm tiers (`ActionButton`,
  `InlineConfirm` reverting after 4 s, `ConfirmDialog` on `alert-dialog`); one `ActionResult` type for every action; flat
  13 rem sidebar with a phase line (`eventPhase()` in `src/lib/phase.ts`); one-line activity entries; `StatCard` deleted;
  `staffLabel()` beside `FIXED_FIELDS`; `TRACK_SHORT`; demo help text asks for a 2-minute video or a live URL.
- Rulings:
  - The judge pages (queue, score page, `ScoreForm`) keep their old look until Slice D rewrites them.
  - `/backstage/admin` stays until Slice C merges it into Now; judging tabs are Ranking · Assignments · Final until
    Slice E makes them Progress · Ranking · Final. Criteria is already a weights line under Ranking.
  - `Freshness` remounts a small clock on every server render (keyed by render time) instead of setting state in an
    effect; it turns red after three missed intervals. `AutoRefresh` now also refreshes when the tab becomes visible.
  - The phase line reads Build → Judging open/closed → Final open/closed → Published from `event_state` and the
    deadline; Slice E adds the controls.
- Codex review of Slice B (`7b56c10`): 4 important, 6 minor. Fixed in the Slice C commit:
  - Publishing (first time and again) is behind a `ConfirmDialog`, not only "Publish anyway".
  - The open/close judging dialogs are keyed by operation, so a phase change by another admin can't turn an open
    "Close judging" dialog into "Open judging".
  - Extending an unlock counts from the end of the running unlock (`unlockUntil(..., current)`), never shortening it;
    the detail page shows "until 18:25 · 15 min left".
  - Opening judging is refused while results are published ("Unpublish the results before opening judging again").
  - `useAction` clears the old result when a new request starts; `Figures` is a valid `dl > div > dt + dd` with a
    stretched link; `Dot` reads its state to screen readers; the Correct buttons get their staff label from the server.
  - Ruling: the table-label double-submit finding is moot, Slice C removed table labels.

### Slice C: Now page and Teams
- Done: Now (phase strip with countdown, staff notice editor, figures, Needs attention, per-track table, 15 s
  freshness); staff notice (`event_state.notice`) shown on every page by the layout; Teams with segmented status
  (All · Handed in · Draft · Needs attention) and track filters, judge dots, flags, draft completeness ("Draft · 4/6"),
  `?flag=draft|analysis-failed|unlocked|unjudged`; team detail with a Judging block (dots, score, Reopen/Revoke) and a
  read-only mentor view; bulk unlock (drafts or everyone, 10/15/30 min, reason, one audit row); `/backstage/admin`
  redirects to Now. Verified on dev: every Needs-attention and figure count equals the row count of the list it links to.
- Rulings:
  - Teams keeps its URL `/backstage/admin/submissions`; it is now open to mentor and crew (`team:["read"]`). Crew sees
    the list without row links (answers need `submission:["read"]`); mentors open a read-only detail without judging,
    unlock, correct or history. Mentors land on Teams.
  - Counts and lists come from one function (`loadTeams` → `teamFlags`, `coverage`), computed in JS over the ~100
    teams, so a number can't disagree with its list (audit M7). Drafts count as "needs attention" from 17:00; "fewer than
    2 judges" from the deadline. Crew's Needs attention shows drafts and failed analyses only.
  - "Judges idle 20 min": judging open, open teams, and no save or new assignment for 20 minutes. It links to the
    Assignments tab and the spread row to Judging until Slice E adds the by-judge view and the Spread column.
  - Table labels leave the UI: `TableLabelForm`, `setTableLabel` and `cleanTableLabel` are deleted, lists sort by track
    then name, the evaluations CSV drops its table column. The DB column stays.
  - Bulk unlock never shortens a longer running unlock (`greatest()`).
  - `revalidatePath` from a server action didn't re-render pages viewed with search params (Teams filters, judging tabs)
    on dev; `useAction` and bulk unlock call `router.refresh()` after a success.
  - "Recent changes" leaves the home page; the Activity page is in "if time remains".
- Codex review of Slice C (`b6d30f5`): 7 important, 3 minor. Fixed in the Slice D commit:
  - Bulk unlock shows event-wide counts and says it ignores the list's filters (it showed the filtered count but
    unlocked everyone).
  - Raw SQL timestamps go in as UTC (`toISOString()::timestamp`): Neon sends a `Date` in the server's local zone and the
    `timestamp` column drops the offset, so a Vienna-zone server stored unlocks an hour late. Vercel runs in UTC, dev did not.
  - Bulk unlock is one statement (update + audit CTE), so a draft handing in meanwhile isn't swept up and the audit
    lists exactly the teams changed. Single-team unlocks are conditional on the value read ("Someone changed this unlock
    just now"), so two admins can't shorten each other's.
  - Only current judges count towards coverage (as in `distribute()`).
  - Mentors and crew don't see judge dots, unlocks or judge shortages, and `?flag=unjudged|unlocked` is ignored for them.
  - The score page refreshes every 30 s (notice, judging closed, reopen); the form keeps what the judge typed.
  - "No track" row on Now when a team has no known track; a spread of exactly 20 points no longer counts as far apart.
  - Ruling, not fixed: publishing and reopening judging by two admins in the same moment can both commit. As before,
    one judging operator runs the Judging page on the day.

### Slice D: remote judging, the judge side
- Done: Scoring home (`4 of 9`, progress bar, state line, **Next** on top, done collapsed, final round on top once
  started, 25 s refresh + on refocus, no sidebar trigger and an icon sign-out on phones for judge-only accounts);
  review page with the project panel on the left (one-liner, Demo or a clear "No demo", Repo, how it works, AI summary,
  repo Q&A, notes) and the score panel on the right on desktop, one column with the sticky header on phones; `ScoreForm`
  echoes each value, shows "N left" and jumps to the first gap, scores with keys 1–9/0 on the focused criterion, keeps
  the screen on (Wake Lock), "Add note", and "Next: <team> →" after Finalize; "I know this team" (reason required)
  hands an open evaluation back through a delete + audit CTE. Verified at 390 px and 1440 px with `seed-judge-10`.
- Rulings:
  - Recusal only for open evaluations; a final score needs an organiser to revoke (keeps finished rankings stable).
  - The save state machine is untouched; only the bar's labels and the incomplete-Finalize behaviour changed.
  - Dev pitfall: Turbopack kept serving an old `loadTeams` after a signature change (500 "now.getTime is not a
    function"); restarting `next dev` with `.next/dev` removed fixed it.
- Codex review of Slice D (`4ee099c`): 3 important, 3 minor. Fixed in the Slice E commit:
  - A team a judge handed back is never assigned to them again: `recusals()` (from the audit log) feeds `distribute()`
    (`excluded`), manual assignment and the final's assignments.
  - The score page refreshes itself only while nothing typed there is unsaved (no failed or pending save, no Finalize in
    flight): an offline `router.refresh()` turns into a full navigation, and a remount after a Finalize elsewhere would
    drop local edits. This replaces the page-level 30 s `AutoRefresh`.
  - Mentors don't see "Unlocked" on team detail; only judge-only accounts lose the sidebar trigger (`isJudgeOnly`); Wake
    Lock only while the form is editable and only on touch devices.
  - Ruling, not fixed: a Finalize on a second device while this one is idle still remounts this form on the next refresh;
    nothing local is lost because the refresh waits for every edit to be saved.

### Slice E: remote judging, the admin side
- Done: phase control in the Judging header (`nextStep()`: Open judging → Close judging → Pick finalists → Start final →
  Open final scoring → Close final, each behind a confirm; "Reopen judging" as the only way back); Preflight (capacity of
  present judges vs 2 × handed-in teams at 12 teams per judge, judges without a GitHub login, teams without a track);
  judge presence (`event_state.presentJudges`, ticked in By judge, used by Distribute and the final); Progress by team
  (judge chips with a Reopen/Revoke popover, spread, problem teams first) and by judge (here, done, last activity, avg,
  vs all, spread, Release = hand back open teams in one audit row); pace and projected finish against 20:00; Ranking per
  track with dots, Spread ("add a judge" over 20 points) and dimmed ranks for teams not fully scored; Final as a stepper
  (finalists with "not fully scored" warnings and `topPerTrack()`, pitch order, start, a judge × finalist matrix,
  ranking, publish with readiness); freeze: track scores can't change once the final has started (in the SQL condition
  of every judge write, and admin reopen); judges' final queue follows the pitch order. Logic in `progress.ts`,
  `publication.ts` and `board.ts`; the page is tab components.
- Verified on dev with 100 teams and 17 judges: 15 marked present → Distribute made 166 assignments, all to present
  judges, none to the judge on team 5; Release of a no-show handed back 11 in one audit row and a second Distribute
  covered them; close → finalists (top 1, ties) → pitch order → start (56 = 14 present × 4) → reset → start again →
  open final scoring (track saves refused: "The track round is closed") → close → publish (blocked while open) →
  `/results` shows the winners signed out.
- Rulings:
  - Start final requires judging closed and does not open scoring; "Open final scoring" is its own step (fixes the
    council's "Final open" bug). The final assigns present judges only, when presence is tracked.
  - Presence is a list; while it is empty every judge counts (so forgetting to tick doesn't block distribution).
    Unticking the last judge therefore means "everyone" again; the Distribute heading always says which.
  - `event_state.judgingStartedAt` records the first opening, so the phase reads "Judging closed" (not "Build") after
    the rehearsal closes judging on Dec 17; resetting the track round (Slice F) clears it.
  - Pace counts finalized scores in the last 20 minutes; with none it shows no estimate.
  - Teams per judge for capacity: 12 (about an hour at 5 minutes each, from the ops review).
  - The public `/results` line no longer says "at the tables".
- Codex review of Slice E (`bfab588`): 1 critical, 8 important, 3 minor. Fixed in the Slice F commit:
  - Critical: revoking a track evaluation after the final started bypassed the freeze. Revoke, manual assignment,
    Distribute, Release and a judge's recusal now refuse track-round changes once the final has started (revoke and
    recusal inside the SQL); the controls are hidden on Progress, team detail and the score page.
  - Reset final also closes judging (an open final would otherwise reopen track scoring).
  - Distribute counts existing assignments of every current judge (`covering`), and gives new teams only to present
    judges, so unticking a judge doesn't add a third judge to their teams.
  - Release also marks the judge absent (turning presence on with everyone else if it wasn't tracked), so Distribute
    can't hand the teams straight back.
  - Publishing needs at least one final score of a finalist ("No final score is in yet."), even with "Publish anyway".
  - Start final refuses a finalist that went back to draft or was withdrawn, and names any finalist no present judge
    can score.
  - Once the final has started, open track teams are frozen: they aren't "Next" and don't count in the judge's progress;
    final teams sort by pitch order however the rows arrive.
  - After the final is closed and scored the phase button says "Publish" (with "Reopen final scoring"), not "Open final
    scoring" again; pace and idle judges are hidden during the final; the Ranking's dots and spread come from every score
    that counts in it (former judges included).
  - Ruling, not fixed: a refresh already in flight while a judge types, answered with a Finalize from another device,
    can still remount the form (a ~200 ms window that needs two devices on one evaluation; one device per judge stands).

### Slice F: ceremony and safety nets
- Done: private preview (`/backstage/admin/judging/preview`, `ResultsView` of `computeResults()`, the same function
  publishing stores); MC sheet (`/backstage/mc`, pitch order, names, one-liners, members, print CSS); staged reveal
  (`/backstage/reveal`: → / space / ← / F, track winners then 3rd, 2nd, 1st with ties together, "Publish to /results" at
  the end; it plays the live snapshot once published); reset track round (one audit row, closes judging, clears
  `judgingStartedAt`; refused while a final exists); withdraw/restore a team (`event_state.withdrawn`, reason required,
  audited, filtered in SQL out of every judging query); exports: teams CSV (members, repo, demo, track, status, one-liner,
  submitter email) and judges CSV next to the evaluations CSV, timestamped filenames; People: last sign-in per account and
  a "Judges not signed in" tab; the invite email briefs role, day, judging and "sign in on the device you'll use".
- Verified on dev: unpublish → MC sheet in pitch order → reveal stepped by keys (4 tracks, 3rd, 2nd, 1st) → published
  from the reveal → `/results` live → unpublish → reset final → reset track round (phase back to Build, 0/0) → withdraw
  a team (Distribute then made 164 assignments over 82 teams) → teams and judges CSVs → People shows 16 judges never
  signed in → invited `delivered+crew@resend.dev` as Crew (stored role `crew`, email sent). With the final started,
  forged revoke and distribute calls were refused.
- Rulings:
  - Reveal and MC sheet live in a `(stage)` route group without the sidebar; each page checks access itself.
  - The invite briefing is chosen through magic-link `metadata`, honoured only for server calls (no `Request`).
  - "Paste many invites" is not built (time).
- Codex review of Slice F (`6f737c8`): 7 important, 5 minor. Fixed in the follow-up commit:
  - The reveal sends a fingerprint of the winners it showed (`resultsFingerprint()`); publishing refuses if the scores
    changed since ("Reload the reveal"), so the public never sees different winners than the room.
  - The reveal shows why publishing can't happen yet on its title screen, and offers "Publish anyway…" (with the
    missing-score summary) when scores are missing, instead of a button that would fail.
  - Withdraw/restore is refused once the final has started or results are out (it changes the frozen ranking); the
    control is hidden then.
  - A team's track can't change once the final has started: neither by an admin correction nor by an unlocked team.
  - Judge writes (save, finalize, reopen, recusal) check inside the SQL that the team is still handed in and not withdrawn.
  - Release refuses when nobody would be left present (an empty list means "everyone", the released judge included).
  - Distribute and Release ignore withdrawn teams' assignments (load, coverage, deletion).
  - Reset track round shows whenever track rows exist or judging was ever opened (counted unfiltered); withdrawn teams
    leave Now's judging denominators; the reveal ignores keys on focused buttons and dialogs; the MC sheet needs
    `results:publish` like the reveal.
  - People: "Signed in" now means an active session (sessions are deleted on sign-out and expire after 7 days), "No"
    otherwise; the "Judges not signed in" tab uses the same.
- Codex review of the follow-up (`f62f296`): 1 high, 2 medium, 1 low. Fixed in the closing commit:
  - The fingerprint covers everything the room sees (names, members, repo, track), not only who won.
  - Release counts only current judges in the presence list before deciding someone is left.
  - The track freeze for a team's own save and an admin correction sits inside the write (a save that started just before
    the final can't slip through); the correction is one statement with its audit row.
  - Clicking the reveal's arrows or full screen hands the keys back to the stage.
  - Ruling, not fixed: withdrawing a team while the operator starts the final at the same moment (one operator).
- Closing pass (advisor): Reset track round also clears presence, and `recusals()` only counts hand-backs since the last
  track reset, so the rehearsal doesn't carry into Friday; the `/submit` pitch help no longer mentions tables; the People
  row menu is wider.
- End-to-end on dev after the last SQL changes (real UI writes, other scores SQL-simulated, marked "sim"): distribute 166
  → open → judge 10 autosaved and finalized a track team (74%) → handed back another → admin reopened and revoked through
  the chip popovers → withdrew a team → distribute skipped it → released a judge (absent, 18 present) → redistribute
  covered 82 teams → (sim: track scores, except judge 10's) → close → top-1 finalists (with "not fully scored" warning)
  → start (72 = 18 × 4) → open final → judge 10's queue offered only the final, scored one in the UI (83%) → admin Correct
  of a track refused, other corrections saved with audit → `/submit` track save refused, other saves fine → (sim: final
  scores) → close final (button became "Publish") → reveal showed "8 track scores missing", a forged publish with a stale
  fingerprint was refused, "Publish anyway…" from the reveal went live → People menu → added Crew to an account. Dev was
  then reset (no evaluations, judging closed, nothing published).

## Open
- Ruled, not fixed (all need two people or two devices acting in the same moment; one judging operator and one scoring
  device per judge on the day): concurrent publish/reopen by two admins; a refresh in flight answered by a Finalize from a
  second device; withdrawal racing the start of the final; earlier ones in `docs/plans/dashboard.md`.
- Not built: "If time remains" (⌘K jump to team, `/` and `j`/`k`, Activity page with search, run-of-show card),
  paste-many invites. With "Recent changes" gone from the home page, the global audit log has no screen (team history
  still shows per team; the audit table has everything).
- Only unit-tested, not seen in the browser: flags that depend on the clock (drafts from 17:00, "fewer than 2 judges" after
  the deadline, "Judging closed" vs Build by deadline, unlock countdowns near 18:00), Wake Lock on a phone, printing the MC
  sheet, full-screen on the reveal.
- Seed names repeat (FlowPulse ×5); real data won't, but pitch order and chips key on ids, not names.

## Next
1. Fresh session: release prep per `docs/plans/dashboard.md` "Next" (env vars on Vercel, migrations `0001`–`0005` on
   production, squash-merge on the user's go; nothing in v2 needs a migration).
2. Dec 17 rehearsal on production with real judges, then: unpublish → reset final → reset track round (clears presence and
   hand-backs) → remove test accounts.
3. If time: ⌘K jump to team and an Activity page.
