# Backstage design review: visual design, IA and interaction

I assessed screens from the screenshots and the current code. The judge queue, sign-in, the dialogs, the Criteria tab and `/backstage/results` I assessed **from code only**. The screenshots come from mixed commits: the Ranking shot has three tabs and older calibration copy. Every string I quote below is from the current files. I ignored capture artifacts: the Next dev "N" badge, the sticky bar mid-page in the stitched phone shot, and the short sidebar in full-page shots. Seed data like duplicate names and `T 99999999999999` is not a flaw, with one lesson: a team name alone doesn't identify a row, so the table label has to lead.

---

## 1. What makes it feel "AI"

The root cause is in `docs/plans/dashboard.md` §1: *"The shell and admin patterns follow a reference dashboard (another hackathon's)."* The structure was copied from a generic admin template, not built from the tasks on Dec 18. Each symptom below follows from that.

1. **Everything is a card.** Every block is the same `Card … rounded-xl px-5 py-5 ring-v-line`, at the same weight and padding. A 7-row track count and a 49-row table look identical, so nothing tells you what matters.
   - Screens: Overview, Admin, submission detail (6 cards), Judging (4 track cards, Calibration, Judging, Distribute, Assign by hand, Assignments, Finalists, Final round, Results, Final ranking).
   - The same `Section` card is defined three times: `admin/judging/page.tsx:39`, `admin/submissions/[id]/page.tsx:22`, plus inline `Card`s in `admin/page.tsx` and `(app)/page.tsx`.
2. **A KPI card grid of label, number and caption on three of four admin pages.** It renders 4 across on laptops and 2×2 at ≤1200 px as captured.
   - Several numbers lead nowhere: "Tracks **4** · Each team picks one", "Your access **Admin** · email", "Judges **7** · With the judge role".
   - Several captions are filler: "Only final ones count", "Every assigned judge final", "Of the teams that handed in".
   - Screens: Overview, Admin, and Judging, where it repeats above every tab.
3. **A mono eyebrow on every block.** On the public site the eyebrow sits above a 26 px statement once per section (`SectionHeading.tsx`). Here it is the *only* heading, 13+ times: ANSWERS, TEAM, UNLOCK, HISTORY, TO REVIEW, PER TRACK, RECENT CHANGES, FINALISTS, FINAL ROUND, RESULTS, FINAL RANKING, YOUR SCORE.
   - It also appears in the sidebar: DASHBOARD, EVENT, ORGANISATION.
   - The result is that the brand accent becomes wallpaper.
4. **An explanatory sentence under every heading**, written in a hedged, system-explaining voice. Every page has a subtitle, and most cards have a paragraph:
   - Unlock: "Lets the team edit past the deadline. Counted from 18:00…"
   - Distribute: "Fills gaps only. Existing assignments…"
   - Judging: "Judges can read their teams but not score…"
   - Finalists, Final round, Results, Criteria
   - Calibration: "Raw averages and spread… with fewer than three scores it says little."
   - This reads like generated documentation. It belongs in the runbook, not on the screen.
5. **Duplicated information.**
   - Per-track counts appear on both Overview and Admin.
   - Drafts and Unlocked appear as a stat card *and* as a to-review row.
   - The "All submissions" header button duplicates the sidebar.
   - The Track column stays visible when you've filtered to that track (Submissions shot: "Web3 & beyond" ×7).
   - The role appears in both the sidebar footer and the "Your access" card.
   - The event name appears in the sidebar header and again in the Overview subtitle.
6. **Badges for the normal state.**
   - "Handed in" pill on every row (Submissions).
   - "Final" pill on 38 of 49 assignment rows.
   - "Admin" and "Judge · Mentor" pills (People).
   - When everything is a badge, the one that matters ("Analysis failed") doesn't stand out.
7. **The same action repeated on every row.**
   - Reopen + Revoke ×49 (Jury).
   - Send link + Edit with icons on every person.
   - Pencil "Correct" ×7 (detail).
   - Lock icons on all four unlock buttons.
8. **Template navigation.**
   - "Event / Organisation" groups for 5–6 items.
   - Two overviews: "Overview" and "Admin".
   - "Results" is a nav item for a page that only embeds the public view.
   - Tabs are ghost/secondary buttons sitting *under* the KPI wall (`judging/page.tsx:95`, `people/page.tsx:36`), so they look like buttons, not places.
9. **Chatbot greeting and marketing type scale.**
   - "Hello Test" (`(app)/page.tsx:52`).
   - 26 px page titles at the landing-page `HEADING` size, with `py-6` headers.
   - Everything else is `text-sm` at `gap-6`, so the type has only three sizes and no density shift.
10. **Centred empty states.** `py-12 text-center` with a full sentence: Submissions, People, the judge queue.
11. **Leaked internals.**
    - "via ADMIN_USER_IDS".
    - Lowercase `ready` in mono for the analysis status.
    - `linked` vs `@login` vs `—` in the GitHub column.
    - Participant-voice prompts as staff labels: "What's your project called?", "Who built it with you?".
12. **Timestamps for a one-day tool.**
    - "13 Dec, 18:00" on every row and in every audit entry.
    - Each audit entry is 3 lines (~100 px) with a mono date underneath.
13. **The riskiest actions look the same as routine ones.**
    - "Open judging" is a full-width white button in a card that sits next to Distribute.
    - "Publish results" and "Publish with scores missing" are sibling buttons of equal size.
    - The event's phase is only visible as subtitle text: "Track round · judging is closed".

**What works and should stay**
- The palette, Onest, and mono for table labels and repos.
- `tabular-nums` everywhere.
- The to-review *concept*: counts with chevrons.
- URL-backed filters.
- Per-track ranking tables. They are close to right once the cards are removed.
- The audit log's human sentences ("Julian S. closed judging").
- The two-step inline Revoke.
- The Correct dialog that requires a reason.
- The phone 1–10 grid with 44 px targets and a white filled selection.
- The sticky Finalize bar.
- Honest save states ("Draft saved" only on acknowledgement, "No connection" + Retry).

---

## 2. Design principles

1. **Lines, not boxes.**
   - A section is a 14 px medium heading, optional muted meta and a right-aligned action, then content, with 32 px between sections and a hairline only where tables meet.
   - Keep cards (a) for objects you can pick up: a step in the final, a team on a phone; and (b) for dialogs.
2. **The normal state is silent; only exceptions show.**
   - No badge for handed in, final or admin.
   - Weight or colour only for: draft after the deadline, unlocked, no table, no judge, analysis failed, judges' scores far apart.
3. **Every count is a link** to exactly the filtered list it counts, and shows its denominator ("19/25 tables"). A number with no action gets deleted.
4. **Labels, not sentences.**
   - At most one helper line per screen, and only before an irreversible action.
   - Explanations go in a tooltip or nowhere.
5. **Density depends on context.**
   - Desktop admin: 36–40 px rows, 13 px table text, 20 px titles.
   - Phone judge: 48 px targets, 16 px text, one column.
6. **One global status: the event phase** (Building → Judging → Final → Published).
   - It is always visible, and it changes in exactly one place, behind a confirm.
7. **Time is relative and in event time.**
   - "18:04" today, "3 min ago" for freshness, "12 min left" for unlocks.
   - Show a date only if it isn't the day.
8. **Feedback lives next to the control.** An inline "Saved" or error, then quiet. No toast library, and none needed.
9. **Colour.** Greys only, plus exactly one semantic colour: the existing `destructive` red for broken or blocked (analysis failed, conflict, offline, destructive confirm).
   - My ruling: this does not violate "no accent colour", which is about brand. Red marks errors and is never decoration.
   - White (`foreground`) is the "active / needs you" emphasis.
10. **Motion.**
    - Only state transitions: ≤150 ms opacity or height.
    - No shimmer skeletons, no animated counters.
    - The live-refresh indicator is text, not a spinner.

---

## 3. Information architecture

**Roles and landing pages**

| Role | Lands on | Nav |
|---|---|---|
| Admin (2–4 people: desk + judging operator) | **Now** (`/backstage`) | Now · Teams · Judging · People, plus "Scoring" only if they also hold the judge role. Flat, no group labels. |
| Judge (~10–15, phones) | **Scoring queue** (`/backstage/judging`) | **No sidebar.** Top bar with "Scoring", progress, and an avatar menu (sign out). |
| Mentor | Today: Now (read-only). Proposed: Teams read-only → later a Help queue (slice 6) | Teams (+ Help) |
| Desk volunteer | Use the admin role for Dec 18. No new role; a "desk" role is post-event work. | — |
| Signed-in non-staff | — | Currently sees the Overview participant card. Proposed: `/backstage` shows a single line, "Backstage is for event staff. Your submission is at /submit.", and signs them out or links away. Engineering: `requireViewer` must treat role `user` alone as not allowed. |

**Merge or remove**
- **Overview + Admin → Now.** `/backstage/admin` redirects to `/backstage`. Delete the greeting, the event-facts cards and "Your access".
- **Submissions → "Teams".** The label changes; the URL can stay `/backstage/admin/submissions` to save time.
- **Judging tabs.**
  - Ranking · Jury & assignments · Final & results · Criteria becomes **Progress · Ranking · Final**.
  - Criteria becomes a "Weights" footnote under Ranking (the judge sees them on the phone anyway).
  - Calibration moves into Progress → "By judge".
- **Backstage Results: delete from nav.** The Final step links "Preview /results".
- **Remove all participant-facing parts:**
  - the `/submit` "Your submission" nav item and the `roles: ["user"]` entry in `AppSidebar.tsx:44`;
  - the `mine` query and the "Your project" card in `(app)/page.tsx:30-35, 79-91`;
  - "Participants use GitHub…" in `SignInPanel.tsx:62`;
  - the People subtitle "…Participants sign in with GitHub." and the "Everyone" tab. Replace the tab with search that also finds participant accounts, still needed to promote a GitHub sign-in to staff;
  - access to `/backstage/results` for every signed-in user (`results/page.tsx:13`).
- **For ops and engineering:** GitHub sign-in is the documented *staff fallback*. Demote it to a secondary link ("Use GitHub instead"); don't delete it.
- **Mentors:** today they get only Overview + Results. The submissions pages require `submission: ["correct"]`, which mentors lack. A read-only Teams for mentors (`submission: ["read"]`, no Correct/Unlock/Table controls) is **new work, M**.

---

## 4. Screen by screen

**Shell (`layout.tsx`, `AppSidebar.tsx`, `PageHeader.tsx`)**
- **Sidebar**
  - Width 16rem → 13rem.
  - Header: "Backstage" (14 px medium) plus "Vienna · Fri 18 Dec" muted. Delete the DASHBOARD eyebrow and the group labels.
  - Footer: avatar + name + an icon-only sign-out with tooltip, replacing the full-width outline button.
- **Phase line** in the sidebar header for admins. One line with a dot: "● Judging open · 38/49". Click goes to Judging.
- **PageHeader**
  - A 56 px sticky bar (`h-14 border-b bg-background/90 backdrop-blur`): title at 18–20 px regular, muted meta *inline* after it ("Teams 25 of 33"), actions on the right.
  - Delete the `description` prop; add `meta` and a `tabs` slot that renders underline tabs as the header's bottom edge.
  - Breadcrumbs replace "← All submissions" buttons ("Teams / RelayMint").
- **Content width:** tables full width; reading pages (team detail, Final) capped at `max-w-5xl`.

**Now (replaces Overview + Admin)**
1. **Phase row.** A horizontal 4-step strip (Build until 18:00 → Track judging → Final → Published). The current step is in foreground, the others muted, with a countdown where relevant ("Build ends in 2h 14m"). Read-only here; it links to Judging, where the controls live.
2. **Figures line, not cards.** "25 handed in · 8 drafts · 19/25 tables · 38/49 scores · 14/25 fully judged". Each is a number (20 px) with a label (12 px muted) under it, hairline dividers, and each one links.
3. **Needs attention.** The existing to-review list with zero rows **hidden**, plus new rows: no judge, scores far apart, judge idle >20 min while open.
   - "Drafts" counts only after the deadline.
   - Every row deep-links to an exact filter. Today "Handed in without a table" and "Repo analysis failed" both point at `?status=submitted`, which doesn't match their counts (M7). **Engineering: add `flag=no-table|analysis-failed|unlocked` params.**
   - When empty: one muted line, "Nothing needs you."
4. **Per track.** One compact table: Track | Handed in | Draft | Judged. It exists only here.
5. **Activity.** One line per entry: `18:55` (mono, muted, fixed 48 px column), then "Test Organiser started the final". Rows are 32 px, 8 entries, then "All activity →". Add `AutoRefresh` (the page has none today) with a "Updated 12 s ago" text.

**Teams list (`admin/submissions/page.tsx`)**
- Header: "Teams" with meta "25 of 33". Search on the right; `/` focuses it.
- **Toolbar**
  - Status as a segmented control with counts: All 33 · Handed in 25 · Draft 8 · Needs attention 4.
  - Track as a segmented control with short names (Business · Life sci · Chem · Web3). This needs a `TRACK_SHORT` map in `src/lib/tracks.ts`. Selects are acceptable as a fallback.
- **Columns:** **Table** first (mono, 64 px) | Project (name, then muted mono repo *on the same line*, truncated) | Track (short; hidden when filtered) | Judges (●● / ●○ final dots) | Flags (exceptions only) | Updated (relative, absolute in a tooltip).
- Rows: one line, `h-10`, 13 px, whole row clickable (keep `after:absolute`).
- Remove the outer `rounded-xl ring` wrapper: header hairline plus row hairlines only.
- Empty state: an inline row, "No teams match · Clear filters".

**Team detail (`admin/submissions/[id]/page.tsx`)**
- **Header:** "D20" mono at 20 px, then "RelayMint". Meta: "Web3 · @team19-lead · handed in 19:00". Repo ↗ and Demo ↗ as text links.
- **Left column, Answers as a `dl`.**
  - Labels are short staff labels: Name, One-liner, Track, Team, How it works, Demo, Notes for judges. This needs a label map beside `formFields`.
  - Correct becomes an icon-only pencil, revealed on row hover or focus and always visible on coarse pointers.
- **AI analysis and Repo Q&A** as collapsed disclosures with meta "ready · a1b2c3d". Admins rarely read them.
- **Right rail: no cards, hairline-separated blocks.**
  1. Status key–value list.
  2. **Table:** the input looks like text until focused. Enter saves and a "✓" appears inline. The Save button goes.
  3. **Unlock:** "Unlock for 15m · 30m · 1h · 2h" as a segmented control, no icons, with the rule in a tooltip. When active: "Unlocked · 23 min left" with Lock.
  4. **Judging (new).** Assigned judges with status dot and score, plus Reopen/Revoke here. Today the detail page doesn't show who judges the team, which the desk needs.
  5. History: compact one-line entries.

**People (`admin/people/page.tsx`)**
- Header: "People" with meta "3 staff". Action: "Invite".
- **Columns:** Name (email muted, same cell) | Roles as plain text ("Judge, Mentor") | Tracks (short names or "All") | GitHub (`@login` or blank) | "Last seen" (optional; reads `session`, S–M, useful on the day to spot judges who never signed in) | a "…" row menu (Send sign-in link, Edit access).
- "via ADMIN_USER_IDS" becomes "Admin" plus a small lock icon with tooltip "Set in server config".

**Judging admin (`admin/judging/page.tsx`)**
- **Delete the 4 StatCards.** Header meta: "Track round · **Open** · 38/49 scores · 14/25 teams done", with a 2 px `Progress` under the header.
- **Phase control** on the right of the header: one primary button for the next step ("Open judging", "Close judging", "Start final"). Each opens a Dialog that states the consequence in one sentence. This replaces the `JudgingSwitch` card.
- **Progress tab** (replaces Jury & assignments):
  - **By team** (default): Table | Team | judge chips "Ada ● 48%" and "Second Judge ○". Click a chip for a popover with Reopen and Revoke (two-step). 25 rows instead of 49, and no column of Reopen/Revoke text.
  - **By judge:** Judge | done/assigned | last activity ("3 min ago"; idle >20 min shown in foreground) | avg | vs all | spread. This *is* calibration; delete the paragraph and put a header tooltip on "vs all".
  - **Toolbar:** "[2 ▾] per team · Distribute" and "Assign…" (opens a Dialog with two comboboxes, replacing the "Assign by hand" card).
- **Ranking tab:**
  - One table per track under plain headings ("Web3 & beyond · 6"), no cards.
  - Columns: # | Table | Team | Scores as dots | **Spread** (new: max−min of judge scores; >20 pts shown in foreground with a tip "add a judge") | Score.
  - Ranks of teams not fully scored are dimmed.
  - "Final 1/2" becomes dots, because "Final" collides with the final round.
- **Final tab as a vertical stepper.** Each completed step collapses to one summary line with a "…" menu.
  1. **Finalists.** A table with checkbox | # | Table | Team | Score, and a dashed cut line under the chosen N. Top 1/2/3 as a segmented control. Sticky footer: "5 selected · Save". Done: "✓ 5 finalists · Edit".
  2. **Start final.** Confirm dialog. Done: "✓ Started 18:55 · 35 assignments". "Reset…" sits in the "…" menu.
  3. **Scoring.** The final assignments as a by-team dot grid.
  4. **Ranking.** Final ranking plus CSV.
  5. **Publish.**
     - "Publish results" is the only primary button. When it's blocked, it's disabled with the reason inline: "11 track scores, 9 final scores missing".
     - "Publish anyway…" is a text link that opens a Dialog.
     - When live: "Live since 19:40 · Preview ↗ · Unpublish…".

**Judge queue (`judging/page.tsx`, code only)**
- No sidebar. Top: "Scoring · 3 of 7 done" with a thin progress bar.
- Rows are 64 px:
  - left: table label in mono at 20 px;
  - middle: name, and the track short name muted;
  - right: "—" for to score, "Draft", or "76% ✓".
- The **first unscored row is marked "Next"** in foreground.
- The final round goes on top once it exists.
- Empty: "No teams yet. You'll get them after 18:00."

**Judge scoring on a 390 px phone (`judging/[evaluationId]/page.tsx`, `ScoreForm.tsx`)**

Context: one hand, standing, noisy, bad Wi-Fi.
- **Compact sticky header** once the title scrolls out (44 px): "D4 · LabAgent · 3/5".
- **Top block:** table · track eyebrow, name, pitch. Repo ↗ and Demo ↗ as a row of 44 px-tall text links.
- **One "About the project" disclosure,** collapsed after the first visit, containing What it does, AI summary and Repo Q&A. This replaces three bordered accordions with rotating `+`/`×` glyphs. That puts the first criterion within the first screen.
- **Criteria**
  - Label with the chosen value echoed on the right ("Agent capability … **7**"), weight muted.
  - The help line clamps to 1 line at 13 px; tap the label to expand.
  - Keep the 2×5 grid but raise it to `h-12`.
- **Notes:** an "Add note" link that expands the textarea. "Notes (only staff see these)" becomes "Note · staff only".
- **Sticky bar**
  - Left: "3/5 · Saved 18:04" / "Offline, will retry".
  - Right: Finalize. Don't disable it when incomplete: the label reads "2 left" and tapping scrolls to the first missing criterion.
  - After Finalize: "Final · 76% — **Next: D8 RelayMint →**".
- **Presentational and safe:** layout, wording, next-team link, scroll-to-missing, Wake Lock on this page (S).
- **Risky (it touches the race-fixed save logic; engineering to own):** automatic retry with backoff instead of manual Retry, and `localStorage` draft persistence keyed by evaluation id.

**Sign-in (code only)**
- Eyebrow "Backstage", "Sign in", email field primary ("Email me a link").
- GitHub becomes a secondary link: "Staff without email access: use GitHub".
- Delete "Participants use GitHub…".

**Public /results (`ResultsView.tsx`)**
- Track-winner cards print the track in the eyebrow *and* append "· Business wor…" truncated. Pass `showTrack={false}` there (it already exists, but `Team` inside the tracks section only sets it for… check: tracks already pass `false`). The shot is from an older commit. **Verify on current build.**
- The ceremony needs a projector mode (see §6).

---

## 5. Component and pattern system

Everything below needs **no new npm dependency**. `@base-ui/react` 1.3 already ships `tabs`, `menu`, `popover`, `alert-dialog`, `toast`, `toolbar` and `autocomplete`. `src/components/ui` has `dialog`, `combobox`, `sheet`, `kbd`, `progress`, `tooltip` and `item`, but **not** tabs, dropdown-menu, popover or alert-dialog. Those need `npx shadcn add` (generated files only), following the AGENTS.md `cn` pitfall.

| Block | Rule |
|---|---|
| `PageHeader` (rebuild) | Title + `meta` + `tabs` slot + `actions`. Sticky, 56 px. No `description`. |
| `Section` (one, shared) | `h2` 14 px medium + meta + action. No Card. Replaces 3 local copies and raw `Card` use. |
| `Figures` | Inline value/label pairs, hairline-divided, each an optional link. **Delete `StatCard.tsx`.** |
| Data table | shadcn `Table`. Rows `h-10`, 13 px. First and last cells `pl-4`/`pr-4`. Numbers right-aligned and tabular. Secondary info muted, on the same line. No wrapper ring. Sticky `thead` above 20 rows. Row link via `after:absolute`. |
| Key–value list | `dl` grid `grid-cols-[8rem_1fr] gap-y-2`. Team detail status, People dialog. |
| Status | Dots for evaluation state: ● final (foreground), ◐ draft, ○ to score (muted). Text flags for exceptions; red only for broken. `Badge` is reserved for exception flags. **Rewrite `SubmissionStatus.tsx`** to return nothing for "Handed in". |
| Toolbar | Segmented filters with counts + search on the left, actions on the right, all `h-8`. |
| Empty state | One muted line in place of the content, left-aligned, plus the next action as a link. No `py-12 text-center`. |
| Row actions | One action: icon-only, revealed on hover or focus, always visible on `pointer:coarse`. Two or more: a "…" menu (`shadcn add dropdown-menu`). |
| Confirm tiers | (a) Reversible: no confirm (reopen, table, unlock). (b) Local destructive: inline two-step, auto-reverting after 4 s (Revoke, keeping the existing pattern). (c) Phase or global: Dialog with a one-sentence consequence and the verb as the button (open/close judging, start final, reset final, publish anyway, unpublish). Merge `ActionButton`/`ConfirmActionButton` into these. |
| Feedback | Inline next to the control: "Saved" fades after 3 s, errors stay. **No toasts.** Base UI Toast exists, but inline status is calmer and already works. |
| Time | `relativeVienna()` helper: "18:04" today, "3 min ago" under an hour, absolute in a `title`/tooltip. |
| Keyboard | `/` search · `g n`/`g t`/`g j`/`g p` go to page · `j`/`k` move rows + Enter opens · Esc goes back. Show hints with the existing `Kbd`. |
| Command palette | **Yes, small:** ⌘K "Jump to team" by table, name, repo or login, plus 5 nav commands. Build it from existing `Dialog` + `Combobox` (no cmdk, which the plan rules out). Data is about 100 rows passed from the layout. |
| Delete or merge | `StatCard`; Overview's participant branch; `admin/page.tsx` merged into Now; `results/page.tsx`; the Criteria tab; the 3 `Section` copies; `JudgingSwitch` card (now a header action); "Assign by hand" card (now a dialog); `AuditList` 3-line layout (now 1 line); sidebar group labels. |

---

## 6. New UX features

| Feature | Value | Effort |
|---|---|---|
| Phase strip + single phase control with confirm dialogs | Removes the biggest "what state are we in?" risk on the day | S–M |
| Judge "Next team →" after Finalize + "Next" marker in the queue | Cuts dead time between tables | S |
| Finalize shows "N left" and scrolls to the missing criterion instead of being disabled | Fewer "why is it grey?" moments at the table | S |
| Score spread flag in Ranking (+ in Needs attention) | Spots close calls that need a third judge; the data is already there | S |
| By-judge progress with last activity / idle | The operator finds stuck or absent judges | S |
| "Updated 12 s ago" text + AutoRefresh on Now and Teams | Trust in live numbers; `AutoRefresh` exists | S |
| Relative times + countdowns (unlock left, build ends) | Removes mental arithmetic | S |
| Wake Lock on the score page | The screen doesn't sleep mid-pitch | S |
| ⌘K jump to team | Answers "who's at D12?" at the desk in about 1 s | M |
| Bulk table-label entry: an inline-editable Table column in Teams, Enter moves down | ~90 labels one at a time on detail pages is painful; addresses the "how table labels are assigned" open item | M |
| Projector mode for `/results` (`?present`): full-screen, arrow keys reveal track winners, then 3rd → 2nd → 1st, large type | Closing ceremony moment | M |
| Mentor read-only Teams | Mentors currently can't see teams | M |
| Printable judge route sheet (print CSS of the queue) | Backup for dead phones | S |
| Draft persistence in `localStorage` + auto-retry (engineering; touches race-fixed code) | Bad Wi-Fi, reloads | M, risky |

---

## 7. Copy rules and the 10 worst strings

**Rules**
- Labels are nouns or verbs; no sentences in headers.
- Never explain the system on screen.
- Staff vocabulary: Team, not Submission; Scores, not Evaluations; Track short names in tables.
- Buttons are verb + object, ≤2 words where possible.
- No greeting, no "your", no parentheses.
- Show reasons, not rules: "Close judging first", not a paragraph.
- No env vars or raw enum values.
- Numbers always carry a denominator or a unit.

| # | Where (current code) | Before | After |
|---|---|---|---|
| 1 | `(app)/page.tsx:52-53` | "Hello Test" / "Cursor Hackathon Vienna · Friday, December 18 · WU Library & Learning Center" | Title "Now", meta "Build ends in 4d 22h" |
| 2 | `admin/page.tsx:31` | "Submissions, tables and corrections" | *(delete)* |
| 3 | `people/page.tsx:33` | "Staff accounts, roles and tracks. Participants sign in with GitHub." | meta "3 staff" |
| 4 | `UnlockControl.tsx:31` | "Lets the team edit past the deadline. Counted from 18:00, or from now once the deadline has passed." | "Unlock for" + tooltip "From 18:00, or from now if later" |
| 5 | `admin/judging/page.tsx:170-172` | "Judges can read their teams but not score. Open judging when the build ends." | Header button "Open judging" → dialog "Judges can score until you close it." |
| 6 | `JudgingAdmin.tsx:67` | "Fills gaps only. Existing assignments and scores stay; judges never get their own team." | Tooltip "Fills gaps. Keeps existing scores." |
| 7 | `admin/judging/page.tsx:154-155` | "Raw averages and spread of each judge's final scores. Judges see different teams, so a gap can mean…" | *(delete)*; "vs all" header tooltip "Judge average minus everyone's" |
| 8 | `admin/judging/page.tsx:267`, `:275` | "Publishing shows each track's winner and the final's top three on /results. Close judging first; scores stay private." / "Publish with scores missing" | Step "Publish to /results"; disabled reason "Close judging first"; link "Publish anyway…" |
| 9 | `people/page.tsx:88` | "via ADMIN_USER_IDS" | lock icon, tooltip "Set in server config" |
| 10 | `[id]/page.tsx:47` via `formFields` | "What's your project called?", "Who built it with you?", "What does it do, and how does it work?" | "Name", "Team", "How it works" |

Runners-up:
- "Save 0 finalists" → "Save" + "0 selected".
- "Final 1/2" → dots.
- "Notes (only staff see these)" → "Note · staff only".
- "Your teams to judge" → "Scoring".
- "AI summary of the repo" → "AI summary".
- "7 teams match the filters" → "7 of 33".

---

## 8. If we only do 10 design things before Dec 18

All 10 need no migration and no npm dependency, and fit before the Dec 17 rehearsal. Items 6–7 need `shadcn add` (tabs, dialog-based confirms, optionally dropdown-menu).

1. **Delete every StatCard grid** (Now, Judging) and replace it with one inline figures line where each number is a link. This is the most visible "template" tell.
2. **Un-card the app.** One shared `Section` (plain 14 px heading + hairlines), one `PageHeader` with inline meta and no subtitle. This alone changes the feel from generated to built.
3. **Apply the copy rules.** Strip every subtitle and helper paragraph and rewrite the 10 strings above. Fastest single "less AI" win.
4. **Make it staff-only.** Remove the participant nav, cards and sign-in copy; signed-in non-staff get the one-line notice. Judges land on their queue with no sidebar.
5. **Merge Overview + Admin into Now:** phase strip, Needs attention with zero rows hidden, one per-track table, one-line activity.
6. **Judging:**
   - Remove the KPI cards; underline tabs Progress · Ranking · Final.
   - The phase action in the header behind a confirm dialog.
   - "Publish anyway…" demoted behind a dialog.
7. **Progress by team with judge dots and per-chip Reopen/Revoke,** replacing the 49-row table of text buttons; By judge absorbs calibration.
8. **Teams list:**
   - Badges for exceptions only; single-line 40 px rows with the table label first.
   - Relative times; Track column hidden when filtered.
   - Staff labels in team detail, plus a Judges block there.
9. **Judge phone, presentational only:**
   - Compact sticky header; one collapsed "About the project".
   - Finalize shows "N left" and scrolls to the missing criterion.
   - "Next team →" after Finalize; Wake Lock.
10. **⌘K jump-to-team from the existing Dialog + Combobox,** with `/` for search. If time runs out, swap this for `/results` projector mode before the ceremony.
