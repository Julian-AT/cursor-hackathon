# Backstage v3: clearer layout, insights, staff access, emails, role preview

Branch `feat/backstage-v3`, from `main` at `9fe3d6c` (Backstage v2 live on production since 2026-12-14).

## Why
After v2 went live, the organiser found Backstage unclear. The specific complaints:
- The spacing and layout were hard to read.
- Numbers looked letter-spaced.
- The labelled sidebar groups from v1 were gone.
- There was no analytics view.
- The emails didn't match the wanted look, which was React Email's `vercel-invite-user`.
- They wanted shadcn components everywhere, a Judging area for judges, a Staff & Mentors area with intel, and an editable staff list including `julian.schmidt1005@gmail.com`.

Later in the session they also asked for:
- admins being able to preview Backstage as another role;
- a clearly marked Admin section;
- a clean, clear pass over every page, done with parallel agents.

## Decided
- **Tracks and criteria** are read-only in Settings, at the organiser's choice. Editing them would rewire the submission and scoring core four days before the event.
- **Insights** is open to all staff. Judging and Activity stay admin-only; Repos needs `submission: read` because it links to team pages.
- **Cards, not hairlines.** This reverses v2's calm, card-less direction (`docs/plans/backstage-v2.md`), at the organiser's request. `Section` is a shadcn Card, `Figures` are KPI cards, lists are `Item`s and badges, and tables sit in cards.
- **Numbers.** Onest's tabular figures are wide, so `tabular-nums` became the `num` utility (proportional figures, -0.01em tracking) everywhere in Backstage. Monospace stays only for repo names and GitHub handles.
- **Charts.** shadcn Chart is built on `recharts` 3.8, a new dependency the organiser approved. The categorical colours are blue, orange, aqua and yellow, validated for colour-blind separation on the card surface `#161618`; slot 5 is grey. Animation is off because pages auto-refresh. Context7 was over quota, so the Recharts usage was checked against the installed types only.
- **Navigation.** One source, `src/lib/backstage-nav.ts`, feeds both the sidebar and the breadcrumbs.
  - Shared groups come first: Overview › Now, Judging › Score teams, Teams › All teams.
  - Then one Admin group: Insights, Judging control, MC sheet ↗, Reveal ↗, Staff & Mentors, Access.
  - The admin pages keep their own category in the breadcrumb, for example Admin › Judging › Judging control.
- **Staff list.** The organiser chose a DB-stored list. It is the existing user table, edited on Staff & Mentors › Access. An invite creates the account; the new "Remove access" removes every staff role, audited, and still blocks removing your own admin role. No second pending-email store, since it would duplicate the user table. `ADMIN_USER_IDS` stays as an emergency override.
- **Role preview.** It narrows access; it doesn't impersonate.
  - A `backstage-view-as` cookie names the role, and `getViewer` swaps the roles for it. Pages, server actions and the CSV export then all behave as for that role.
  - Only admins may preview, and only roles whose permissions an admin role already holds (`previewableRoles`). Any other cookie is ignored.
  - A banner on every page leads back.
  - It is a role view, not a person's view: previewing Judge shows the admin's own (empty) queue.
- **Emails.** Hand-written HTML in the `vercel-invite-user` layout, with no background so the mail app's own surface shows through. Colours switch with `prefers-color-scheme` and Outlook.com's `data-ogsc`. The invite names the inviter and shows their avatar → Cursor tile.

## Done (commits on the branch)
- `8c6e2d2`: grouped navigation, card layout, readable numbers; Now page in two columns; Teams and Judging control in cards.
- `255fe92`: Insights page (Submissions, Judging, AI analysis, Activity), with pure aggregations in `src/lib/insights` and their tests.
- `893fa91`: Staff & Mentors overview, and the Access page (People moved there; `/backstage/admin/people` redirects), with Remove access.
- `fd5352c`: the judges' scoring area: queue cards, a progress card, criteria with weights, a score summary and panels per criterion.
- `a2959e0`: the new emails and the inviter passed through magic-link metadata.
- `228933b`: the Admin section and role preview.
- `1614647`: fixes from the review: config admins, stale analysis runs, `revalidatePath` targets, and the submitter counted as their own teammate.
- Polish by parallel agents:
  - `95c6571`: Teams pages and stage screens.
  - `1813940`: Now, Insights, Staff, Access and scoring.
  - `ccdb18d`: Judging control. The white progress bar became KPI cards.
- `3fad78f`: migration `0006`: `help_request`, `team_note` and `submission.github`.
- `e237e10`: My stats for judges, and Insights for all staff. The field only shows once other judges have at least 5 final scores from 3 judges, the viewer's own excluded.
- `f911151`: Settings (run of show, prizes, deadline override), the effective deadline in every check, and the run of show on Now and prizes on stage.
- `4d4730d`: the help queue, staff notes on teams, and migration `0007` (one open request per team).
- `6aa7c3f`: the Activity log with CSV, and the ⌘K palette (no new dependency).
- `de362fe`: Participants list with CSV, and repo facts from GitHub (languages, pushes, commits, stalled teams).
- `2dc9ba1`: navigation and Insights tabs.
  - Overview: Now, Insights.
  - Judging: Score teams, My stats.
  - Teams: All teams, Participants, Help queue.
  - Admin · Judging: Judging control, MC sheet, Reveal.
  - Admin · Staff & event: Staff & Mentors, Access, Activity, Settings.

Production data (2026-12-14):
- Migrations `0001`–`0005` are applied.
- `julian.schmidt1005@gmail.com`, the existing GitHub account and prod's only user, now has role `admin`, with a `user.access` audit row.

## Verified
- `npm run lint`, `npm run typecheck` and `npm run test` are clean at each commit after the fix to `228933b`.
- Checked in Chrome against the dev branch:
  - admin on every page;
  - judge at 1280 px and 390 px;
  - mentor and crew (QA agent);
  - the preview flow: switch to Judge, see an admin page redirect and the export return 403, then go back.
- Emails were rendered to HTML and viewed in light at 1100 px and dark at 390 px.

## Open
- Migrations `0006` and `0007` must run on Neon `production` before the merge. Both are additive.
- The participant side of the help queue (the "Get help" dialog in /submit) hasn't been seen in a browser. No participant session can be made without GitHub OAuth. It's covered by tests only.
- A full repo-facts refresh runs 20 batches one after another. With slow GitHub that can approach 100 s; it's well under the 300 s function limit.
- Teammates who signed in but never submitted can't be matched to their GitHub handle, so they appear twice in Participants. Fixing that needs the GitHub login stored on the user.
- On phones, judge-only accounts have no sidebar, so they have no ⌘K trigger. ⌘K still works from a keyboard.
- Vercel Production still lacks `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_USER_IDS`. Until they're set, no email goes out; sign-in works with GitHub.
- No email has been sent to a real inbox. Gmail ignores `prefers-color-scheme` and inverts on its own; the design relies on not fixing a background, but that's untested in Gmail and Outlook desktop. One real send to `julian.schmidt1005@gmail.com` would settle it, but only with the organiser's OK.
- The inviter metadata path (`signInMagicLink` → `sendMagicLink`) is covered by tests of the email builder only. One invite on dev to a `delivered@resend.dev` address would exercise it.
- The prod test submission `Julian-AT/medlyn` still counts as a team.
- The dev branch has 100 synthetic final scores from this session's chart checks; the backup is in the session scratchpad. Someone else was using dev at the same time (judging was opened, audit rows appeared).

## Next
1. Squash-merge into `main` on the organiser's go, then watch the production deploy.
2. Set the three env vars, send one real invite to check Gmail, and remove the medlyn test submission.
3. The Dec 17 rehearsal, as in `docs/plans/backstage-v2.md`.

## Stage slides and 404 (branch `feat/stage-slides`, 2026-12-14)
- **Done:**
  - `/backstage/reveal` as an animated deck: ASCII title, a track intro and reveal per track (spotlight, glyph scramble, burst), finalists, places, the overall winner and a closing slide with partner logos. It's driven by keyboard or a clicker, and the blocker and publish states are kept.
  - `/backstage/pitch` (new): an intro, the line-up, and a "Now pitching" slide per finalist with a pitch timer (amber at 30 s, red with overtime), plus a jury slide.
  - `/results` in the homepage style.
  - A 404 page in the hero design.
  - Effects are written with GSAP and CSS in `src/components/stage/effects`; no new dependency.
- **Decided:**
  - The pitch deck and `/results` use the landing page's type system: stage utilities in `globals.css` for slides, the landing's web sizes for `/results`. The organiser preferred the reveal's original, larger type, so the reveal was reverted to it (`a0e1593`).
  - The Cursor × SpaceX art is shifted right by 17.5%, because the swoosh's faint tail fills the image's right third.
- **Verified:**
  - Lint, typecheck, tests and the build pass.
  - The real reveal, pitch empty state, `/results` before publication and the 404 page were checked in Chrome.
  - Winners, ties and finalists were checked on temporary fixture routes only, because dev has no finalists or results.
- **Open:**
  - Run on the venue projector, the clicker and the venue laptop at the Dec 17 rehearsal; frame rate there is unknown.
  - Set `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_USER_IDS` in Vercel Production.
  - Remove the `Julian-AT/medlyn` test submission on prod.

## Judges see teams (branch `feat/judges-see-teams`, 2026-12-18)
- **Done:** judges hold `team: ["read"]` and get Now, All teams and Participants in the sidebar, breadcrumbs and ⌘K, with the same view as crew.
- **Decided:**
  - Now is gated by the nav's role list (`navAllows`), not by `team: read`, so mentors still don't get it.
  - `/backstage` is no longer the landing dispatcher. Sign-in, invite links and the GitHub and magic-link callbacks go to `/backstage/sign-in`, which sends a signed-in viewer to `homeFor`. Judges still land on Scoring.
  - ⌘K and the crew-level view for judges: superseded by "Judges get the admin view" below.
- **Verified:** lint, typecheck, tests and the build pass. Not checked in a browser: that needs a database and a staff sign-in.
- **Open:** sign in once as a judge on dev and open Now, All teams, Participants and ⌘K.

## Judges get the admin view (branch `feat/judges-admin-view`, 2026-12-18)
- **Done:** judges see All teams, team pages, Participants and Now as admins do, read-only. ⌘K links every team to its team page.
- **Decided:**
  - Judges hold `submission: read`, so they open team pages (answers, AI summary, repo Q&A, status) and gain the Insights Repos tab (languages, commits, stalled repos; no scores). Every action and write on those pages sits behind `submission: correct`/`unlock`, `evaluation: manage`, `note: write` or `results: publish`, which judges don't hold.
  - New actions, held by judges and admins only, so mentors' view doesn't change: `team: unlocks` (the "Unlocked" flag and its time left, on the list and the team page) and `participant: email` (the Email column on Participants).
  - `note: read` (mentors, admins) gates staff notes on team pages. Judges don't see them, so help a team got can't sway a score.
  - Kept from judges: the Judges column, "Fewer than N judges" flag, the Judging section on team pages (other judges' names and scores, assignment and withdraw controls), History (corrections, unlocks, withdrawals with reasons), Unlock, answer corrections, CSV exports, bulk unlock, and on Now the judging figures, admin attention rows, notice form and run-of-show edit link.
  - ⌘K: no role scores without `submission: read` any more, so the judge-queue entries were removed; a judge's own teams open their team page, and scoring is under Score teams.
- **Verified:** `npm run check` (lint, typecheck, tests, build) passes. Not checked in a browser: that needs a database and a staff sign-in.
- **Open:**
  - Confirm judges may see participants' emails; drop `participant: ["email"]` from the judge role to undo.
  - Sign in as a judge on dev and open All teams, a team page, Participants, Now and ⌘K.
