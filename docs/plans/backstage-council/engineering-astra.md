# Backstage — engineering council review

**Recommendation:** Turn `/backstage` into a role-specific event operations console. Keep the existing judging engine, consolidate the two overview pages, introduce a shared live-data layer, and prioritise exceptions that require human intervention.

The underlying implementation is considerably better than the interface suggests. The main architectural problem is that presentation, workflow decisions, data fetching and mutation handling have grown together, especially around judging.

With four development days before rehearsal, I would spend approximately **40% on reliability, 35% on operational functionality, 15% on cleanup and 10% on polish**.

Read-only review completed against the current workspace. No files changed, servers started, migrations applied, database operations performed or tests executed.

References below use `B/` for `src/app/backstage/(app)/`, `D/` for `src/components/dashboard/` and `L/` for `src/lib/`.

---

## 1. Code-level cleanup

### Concrete problems

| Finding | Evidence | Recommended change |
|---|---|---|
| Two competing homepages | `B/page.tsx:21–89`, `B/admin/page.tsx:16–86` | One role-aware `/backstage` home. Redirect `/backstage/admin` there and remove the redundant navigation entry. |
| Oversized judging page | `B/admin/judging/page.tsx:1–416` | Extract four independently loaded tab components. Keep the page responsible for access, URL parsing and composition. |
| Oversized mutation module | `B/admin/judging/actions.ts:28–220` | Separate assignment, round-management and publication operations into domain modules. Keep authorised server-action wrappers thin. |
| Duplicated assignment tables | `B/admin/judging/page.tsx:186–223,286–317` | One `AssignmentTable` accepting a round and typed rows. |
| Duplicated ranking tables | Same file, `110–151,318–359` | One `RankingTable` with configurable track/table columns and explicit completion indicators. |
| Duplicated section containers | `B/admin/judging/page.tsx:39–49`, `B/admin/submissions/[id]/page.tsx:22–33` | Shared `Section` component. Introduce consistent table, empty-state and toolbar primitives. |
| Business logic in JSX | `B/admin/judging/page.tsx:62–72,226–278,385–400` | Extract progress, finalist candidates, publication readiness and calibration comparisons into pure domain functions. |
| Tested logic bypassed by UI | `L/judging/results.ts:22–25`, `D/JudgingAdmin.tsx:173–177` | Reuse `topPerTrack()` or its underlying predicate. The picker currently independently implements top-N selection. |
| Inconsistent action results | `B/admin/people/actions.ts:13`, `B/admin/submissions/actions.ts:12`, `B/admin/judging/actions.ts:17`, `B/judging/actions.ts:13` | One generic `ActionResult<T>` with typed failure codes, optional message and typed success data. |
| Inconsistent error handling | `D/JudgingAdmin.tsx:12–27`, `D/StaffDialogs.tsx:91,169,217`, `D/ScoreForm.tsx:53–73` | Shared mutation hook for pending, expected refusal, transport failure and accessible feedback. Keep scoring's specialised save state machine. |
| Mixed data fetching | `B/page.tsx:26–33`, `B/judging/actions.ts:21–34`, `L/admin/queries.ts`, `L/judging/queries.ts` | Pages consume domain queries. Remove inline Drizzle calls from pages and extract scoring eligibility queries. |
| Cross-domain coupling | `L/judging/queries.ts:4` | Move UUID validation, submission SQL projections and table ordering out of `admin/queries.ts` into shared modules. |
| Roles defined repeatedly | `L/roles.ts:15–28,52–58`, `L/admin/people.ts:4–5`, `D/StaffDialogs.tsx:16`, `B/admin/people/page.tsx:75–78` | One staff-role registry, one effective-role resolver, one label map. |
| Fragile audit rendering | `D/AuditList.tsx:14–46,56–72` | Typed audit action catalogue with target kinds, human-readable summaries and links. Several judging events currently omit the affected team or judge. |
| Filter lifecycle | `D/SubmissionFilters.tsx:22–40` | Cancel pending debounce on unmount and synchronise local filters when URL navigation changes them. |
| Naming inconsistency | `B/layout.tsx:8–14`, `D/AppSidebar.tsx:90`, `L/email.ts:27–36` | Use **Backstage** consistently in visible text, metadata and emails. Keep internal `dashboard` directory names until after the event, as previously decided in `docs/plans/dashboard.md:165–168`. |

### Proposed target structure

```text
src/app/backstage/
  sign-in/
  (app)/
    layout.tsx
    page.tsx                 # Role-aware operations home
    judging/                 # Judge's own work
    help/                    # Mentor queue
    admin/
      submissions/
      people/
      judging/
        page.tsx
        actions.ts
        export/
      audit/
    live/route.ts            # Small, permission-scoped updates

src/components/dashboard/
  shell/                     # Navigation, header, command palette
  shared/                    # Section, tables, feedback, freshness
  operations/
  submissions/
  people/
  judging/
    RankingTable.tsx
    AssignmentTable.tsx
    JuryTab.tsx
    FinalTab.tsx
    ScoreForm.tsx
    useScoreDraft.ts
  help/

src/lib/
  access.ts
  roles.ts
  event-state.ts
  dashboard/
    action-result.ts
    navigation.ts
    operations.ts
    live.ts
  admin/
    people.ts
    submissions.ts
    audit.ts
    queries.ts
  judging/
    queries.ts
    progress.ts
    eligibility.ts
    publication.ts
    mutations.ts
    ranking.ts
    ...
```

**Avoid a wholesale rewrite.** Extract components while implementing features that need them. Preserve the existing pure scoring, conflict, ranking, distribution and CSV modules. They already have useful test coverage.

---

## 2. Removing participants safely

The important distinction is between **having an account** and **being authorised to enter Backstage**. Participants still need accounts, GitHub authentication and `/submit`.

### Required changes

| Area | Change |
|---|---|
| Roles | Keep `user` as the default non-staff role. Remove `help: ["request"]` from that role if participant help is discontinued. Preserve parsing, fallback and staff demotion semantics. `L/roles.ts:8–28,38–45`, `L/admin/people.ts:52–56`. |
| Staff membership | Centralise `STAFF_ROLES` and implement `isStaff(roles)`. Explicit allowlist of `admin`, `judge`, `mentor`, and later an approved desk role. Unknown roles must grant nothing. |
| Environment admins | Resolve `ADMIN_USER_IDS` before checking staff membership. Reuse the same resolver for access, People and email eligibility. Preserve the banned-user check. `L/access.ts:16–21`. |
| Page protection | Make `requireViewer()` require staff membership by default, or rename it `requireStaff()`. Retain per-page permission checks. `L/access.ts:28–34`, `B/layout.tsx:13–18`. |
| Actions and routes | Explicitly enforce staff membership in `assertCan()` and protected route handlers, alongside their specific permissions. Preserve evaluation ownership checks. `L/access.ts:36–41`, `B/admin/judging/export/route.ts:8–13`. |
| Navigation | Remove `/submit`, `SendIcon` and participant-only navigation. Generate sidebar and command palette entries from a shared permission-aware registry. `D/AppSidebar.tsx:24–53,93–108`. |
| Overview | Delete `mine`, the participant query, submission CTA, participant stat fallback and associated imports. Replace generic cards with role-specific work. `B/page.tsx:26–33,49–58,77–89`. |
| Results | Remove the redundant internal results page and link directly to public `/results`. Redirect old `/backstage/results` bookmarks to `/results` through the staff gate or retire the route. Keep full rankings and publication controls admin-only. `B/results/page.tsx:11–30`. |
| Sign-in | Replace participant-facing copy with “Backstage is for organisers, judges and mentors. Use your invited email address.” Update metadata and magic-link emails. `src/app/backstage/sign-in/page.tsx:7–17`, `D/SignInPanel.tsx:55–81`, `L/email.ts:27–36`. |
| GitHub | Remove the GitHub button, SVG, separator, pending state and handler from Backstage sign-in. Keep the global GitHub provider and `/submit` unchanged. Staff already using GitHub can authenticate through `/submit` as an emergency fallback. `D/SignInPanel.tsx:12–19,30–42,66–74`, `L/auth.ts:50–55`. |
| Magic links | Restrict delivery to existing, non-banned, effective staff accounts, including environment admins. Currently **any existing account** qualifies. Preserve generic responses and minimise timing differences. `L/auth.ts:58–66`. |
| People | Keep an admin-only way to find existing accounts and promote them. Otherwise an existing GitHub account cannot be invited through the current workflow. Replace “Everyone” with an intentional account lookup. `B/admin/people/page.tsx:20–33,74–105`. |
| Resend | Check the target's current staff eligibility server-side. The UI hides the button for participants, but `resendLink()` only verifies account existence. `B/admin/people/actions.ts:83–94`. |
| Demotion | Change copy to “Removing all staff roles revokes Backstage access.” Preserve `storedRoles([]) → ["user"]`. `D/StaffDialogs.tsx:193`. |
| Documentation | Supersede the participant decisions and planned slice 7 in `docs/plans/dashboard.md:176–196,259–262`. |

### Redirect contract

| Visitor | `/backstage` | `/backstage/sign-in` | Restricted admin page |
|---|---|---|---|
| Signed out | Sign-in | Sign-in form | Sign-in |
| Participant | `/submit` | `/submit` | `/submit` |
| Judge or mentor | Staff home | Staff home | Staff home |
| Admin | Operations home | Operations home | Allowed |
| Banned | Denied | No usable staff login | Denied |

Avoid a redirect loop by keeping `getViewer()` capable of distinguishing an authenticated participant from an anonymous visitor. The current sign-in page redirects **every** viewer to `/backstage` at `src/app/backstage/sign-in/page.tsx:13`.

### Permission refinement

The current `submission:read` permission is shared by judges and mentors, while administrators' access to submission pages depends on `correct`. Admins also have `evaluation:score` despite the sidebar exposing the queue only to judges.

Before adding more screens, distinguish:

- **Judge:** assigned submissions and own evaluations.
- **Mentor:** permitted team reference data, help requests and mentor notes.
- **Admin:** all operational data, management and publication.
- **Desk volunteer, if approved:** team lookup, check-in and table assignment only.

Never use generic submission read permission to expose the entire payload to every staff role. Use role-specific query projections.

**Migration impact:** None required for the staff-only conversion. Roles are already stored as text in `src/db/auth-schema.ts:10`.

---

## 3. Feature proposals

Effort estimates assume one engineer familiar with the repository, including basic verification.

- **S** — roughly 1–3 hours
- **M** — roughly half to one day
- **L** — roughly 1–3 days or substantial rehearsal requirements

All schema proposals are additive. No new npm dependencies proposed.

### Operations and navigation

| # | Feature | Value | Effort | Data / schema | Main risk |
|---|---|---|---|---|---|
| 1 | Role-specific live operations home with outstanding work | Critical | M | Existing aggregates | Too many unrelated indicators |
| 2 | Event clock, deadline and current phase | High | S | `site.ts`, `event_state` | Clock drift, misleading phase assumptions |
| 3 | Actionable exception list with exact filtered links | Critical | S | Existing submissions | Counts disagreeing with lists |
| 4 | Last successful refresh, stale warning, manual refresh | Critical | S | Client state | Showing cached numbers as live |
| 5 | ⌘K command palette for pages, teams and tables | High | M | Existing scoped queries | Leaking inaccessible results |
| 6 | Staff announcement banner with expiry | High | S | New `event_state` key | Old announcement remaining visible |
| 7 | Announcement acknowledgement and recipient targeting | Medium | M | `staff_announcement`, `announcement_ack` | Unnecessary complexity |
| 8 | Event-day runbook with contacts and escalation steps | High | S | Static configuration | Outdated contact information |
| 9 | Staff readiness checklist | High | S | Roles, profiles, assignments | Confusing invitation with attendance |

### Submissions and venue

| # | Feature | Value | Effort | Data / schema | Main risk |
|---|---|---|---|---|---|
| 10 | Inline table editing and keyboard progression | High | M | Existing `table_label` | Concurrent edits |
| 11 | Duplicate and missing table detection | High | S | Existing labels | Shared tables may be intentional |
| 12 | Table directory grouped by room or zone | High | S | Labels and static venue config | Incorrect room mappings |
| 13 | Interactive floor plan | Nice | L | Venue geometry and table coordinates | Venue changes and mobile usability |
| 14 | Team-level check-in | Medium | M | Add `checked_in_at`, `checked_in_by` or separate table | Teams may have no submission yet |
| 15 | Individual attendee check-in | Medium | L | Separate attendance roster | No authoritative participant roster currently |
| 16 | Audited resolution of disputed repo claims | Critical | M | Existing submissions and audit, optional claim history | Losing another team's legitimate work |
| 17 | Unlock expiry countdown and active-unlock queue | High | S | Existing `reopened_until` | Wrong deadline assumptions |
| 18 | Analysis health and fallback usage view | High | S | `analysis_run`, `submission.analysis` | Treating intentional fallback as failure |

### Judging and ceremony

| # | Feature | Value | Effort | Data / schema | Main risk |
|---|---|---|---|---|---|
| 19 | Judge progress matrix by round, drafts, finals and last activity | Critical | M | Existing evaluations | Last activity does not prove presence |
| 20 | Coverage report with zero judges, below target and unresolved conflicts | Critical | M | Existing data, persist target in `event_state` | Eligibility changes after distribution |
| 21 | Distribution preview with workload and exceptions | High | S | Existing `distribute()` | Preview becoming stale |
| 22 | Reassign outstanding evaluations when a judge leaves | High | M | Evaluations and audit | Accidentally discarding drafts |
| 23 | Judge's next unfinished team and table route | High | S | Existing queue | Route order differs from venue layout |
| 24 | Judge queue refresh and assignment-change indicator | Critical | S | Existing queue/state | Refreshing an active scoring form |
| 25 | Recoverable offline score drafts | High | M | Browser session storage, evaluation revision preferred | Stale scores or private notes on a shared device |
| 26 | Publication readiness checklist and explicit override reason | Critical | M | Existing data and audit JSON | Blocking legitimate organiser decisions |
| 27 | Private winners preview matching public rendering | High | S | Existing `buildResults()` and `ResultsView` | Preview diverging from publication |
| 28 | Ceremony projector mode with automatic slides | Medium | M | Published snapshot only | Premature disclosure |
| 29 | Printed judging sheets and emergency assignment lists | High | S | Existing assignment data | Sensitive information left on paper |
| 30 | Versioned publication history and previous snapshot recovery | High | M | New `results_snapshot` table or audit JSON | Restoring an obsolete result |

### Mentoring, audit and communication

| # | Feature | Value | Effort | Data / schema | Main risk |
|---|---|---|---|---|---|
| 31 | Staff-created mentor queue with claim, release and resolve | High | M | `help_request` | Simultaneous claims |
| 32 | Participant help request inside `/submit`, if wanted | Medium | M | Same queue, separate owner-authorised action | Spam and additional participant UX |
| 33 | Mentor notes on team records | Medium | M | `mentor_note` | Sensitive notes influencing judging |
| 34 | Searchable audit history by actor, team and action | High | M | Existing audit table | Exposing private audit payloads |
| 35 | CSV team, assignment and progress exports | High | S | Existing data and CSV utility | Private information in downloads |
| 36 | Downloadable event recovery snapshot | Critical | M | Existing tables, restricted export | Sensitive data and untested restoration |
| 37 | Resend reminders to selected outstanding judges | Medium | M | Existing email sender, delivery log | Duplicate sends and provider limits |
| 38 | Operational incident log with owner and resolution | Medium | M | `incident` table | Extra workflow during a busy event |

### Feasibility decisions

**Build now:** operations home, actionable exceptions, judge progress, coverage, freshness, queue refresh, publication readiness and exports.

**Build if capacity remains:** command palette, staff announcement, table editing, audit search and the staff-created mentor queue.

**Defer:** graphical venue mapping, individual check-in, notification infrastructure, sophisticated offline synchronisation and publication history.

A team-level check-in feature deserves particular caution. `src/db/schema.ts:31–54` models a submission as one repo and one submitter. It cannot represent 300 attendees arriving at 10:00 before repositories have been selected. A separate attendance source would be needed.

---

## 4. Reliability and event-day scale

### P0 — Issues that can change or misrepresent results

#### A. Starting the final can falsely report that scoring is open

`B/admin/judging/actions.ts:130–149` creates assignments and sets `finalStartedAt`, but never sets `judgingOpen`. Its success message says “Final open”.

The judge form separately requires `judgingOpen` at `B/judging/actions.ts:28–29`.

**Fix:** distinguish final preparation from scoring availability. Show “Final prepared · scoring closed” with an explicit open control, or deliberately open scoring in the same audited batch after an organiser decision.

Also remove “Rerun after changing finalists” in `B/admin/judging/page.tsx:248–256`. Finalists are already immutable after starting.

#### B. Coverage and publication readiness measure different things

`B/admin/judging/page.tsx:69–72` considers a team fully scored when every assigned judge has finalised. A team with one completed evaluation out of an intended three qualifies.

`B/admin/judging/actions.ts:162–173` checks outstanding assignments and teams with zero assignments. It does not check the intended coverage target.

**Fix:** persist the chosen track-round target, report actual versus expected coverage and surface shortfalls before publication. Preserve the organiser's decision to show partial live rankings.

The incomplete-publication override currently calls `publishResults(true)` directly. Require confirmation with the actual outstanding counts, record the override and reason in the audit entry. The current audit at lines 188–191 only records the number of overall winners.

#### C. Removed judges and changed conflicts create inconsistent reports

- `L/judging/distribute.ts:33–40` ignores former judges when filling gaps.
- `L/judging/queries.ts:40–61` still includes their evaluation rows.
- `L/judging/ranking.ts:24–40` counts their finalised scores.
- `B/judging/actions.ts:30–33` rechecks conflicts on save.
- `L/judging/conflict.ts:13–19` relies on the manually entered GitHub login.

A demoted judge can leave an outstanding evaluation nobody can finish. A corrected teammate list can turn an existing assignment into a conflict.

**Fix:** introduce an eligibility exception report. Require explicit admin resolution for affected assignments and preserve existing final scores until adjudicated. Flag missing judge GitHub logins before distribution.

#### D. Stale score writes after reopening

`B/judging/actions.ts:51–56,69–76` correctly checks ownership, status and judging state inside the update. A previous draft can still arrive after a finalisation followed by an admin reopen.

`D/ScoreForm.tsx:87–96` also retries unsaved edits during unmount, which increases the importance of detecting obsolete writes.

**Preferred fix:** additive evaluation revision, incremented on every mutation including admin reopen, with conditional writes and explicit conflict responses. Serialize each form's saves and return the acknowledged revision.

This was previously deferred in `docs/plans/dashboard.md:130–132`. I would reopen that decision if implementing persistent offline recovery. Otherwise keep Friday's existing retry behaviour and enforce one active scoring device per judge.

#### E. Submission integrity remains a dashboard dependency

`src/app/submit/actions.ts:44–79,119–132,138–160` separates eligibility checks from writes. The existing plan documents deadline races, repo squatting and stale saves at `docs/plans/dashboard.md:224–238`.

An organiser cannot trust a judging board if a repo can be wrongly reserved or a stale submission can invalidate the displayed state.

**Priority:** documented recovery for disputed repo claims, conditional deadline checks and explicit hand-in verification. These deserve attention ahead of additional dashboard decoration.

### P1 — Data access and polling

| Current behaviour | Impact | Fix |
|---|---|---|
| Every judging tab performs five independent domain queries, including Criteria | `B/admin/judging/page.tsx:55–64` | Load only the selected tab's data. Criteria requires no judging datasets. |
| Entire admin judging page refreshes every 15 seconds | `D/AutoRefresh.tsx:7–15`, `B/admin/judging/page.tsx:86` | Poll compact progress data, refresh full tables only when changed. |
| Every evaluation query includes scores, notes and timestamps | `L/judging/queries.ts:40–61` | Separate progress, ranking, assignment and full CSV projections. |
| Submission lists return every matching row | `L/admin/queries.ts:41–73` | Retain the current narrow projection. Add pagination only where useful, avoid repeated list polling. |
| Every autosave fetches the complete submission, event state and profile before updating | `B/judging/actions.ts:21–34`, `L/judging/queries.ts:83–91` | One narrow eligibility query plus conditional write. Avoid loading AI answers, summaries and suggestions on every tap. |
| Public results refresh every 30 seconds for every visible visitor | `src/app/results/page.tsx:18–26` | Read only the published key, use a small version check or reserve automatic refresh for projector mode. |
| Overview audit fetches full JSON including potentially large reset snapshots | `L/admin/queries.ts:96–113`, `B/admin/judging/actions.ts:209–217` | Fetch a narrow summary by default. Retrieve full audit data only for authorised detail views. |
| People uses a correlated GitHub-account existence check and allows 500 rows | `L/admin/queries.ts:119–143` | Keep staff list small, use intentional account search and verify query plans before indexing. |
| Repeated array scans for ranking and progress | `L/judging/ranking.ts:24–40`, `B/admin/judging/page.tsx:69–72,90,268–275` | Group evaluations once by team and judge using maps. |

**There is no obvious SQL N+1 problem in the reviewed dashboard lists.** The current queries generally use joins and bulk reads. The repeated `.filter()` and `.some()` operations are CPU-side scans. At 100 teams, repeated network reads, rendering hundreds of interactive rows and carrying unnecessary JSON are the higher priorities.

### Estimated load

Illustrative estimates from code paths, excluding authentication queries, retries, framework overhead and unrelated traffic.

| Scenario | Approximate load |
|---|---:|
| 5 administrators on judging, current implementation | 100 domain queries/minute |
| 10 administrators on judging | 200 domain queries/minute |
| 25 judges, each making 6 debounced saves/minute | 600 domain statements/minute |
| 300 visible public results pages | 600 event-state reads/minute |
| 80 teams simultaneously waiting for analysis at two-second intervals | Up to 2,400 polling requests/minute |

The analysis flow already has visibility and in-flight guards at `src/components/submit/useAnalysis.ts:65–96`. Its polling still competes for the same database and functions.

These estimates are **workload calculations, not measured capacity limits**. The dangerous periods will be synchronised activity at the submission deadline, judging opening and publication.

### Live updates without WebSockets

**Choose polling for Friday.** SSE introduces connection lifetime management, reconnection, cross-instance event delivery and operational testing. Vercel functions have finite execution durations, and a durable fan-out mechanism would add complexity to the existing HTTP database architecture. [Vercel function limits](https://vercel.com/docs/functions/limitations)

Recommended implementation:

| Surface | Refresh approach |
|---|---|
| Admin operations board | Compact aggregate GET every 15 seconds |
| Judge queue | Every 20–30 seconds and immediately on returning to the tab |
| Active scoring page | Lightweight availability/version check, preserve local edits |
| Mentor queue | Every 15–20 seconds |
| Staff announcements | Piggyback on existing live responses |
| Criteria, People, audit and submission detail | Manual refresh or mutation-driven |
| Projector | Published snapshot check every 15–30 seconds |

Shared polling behaviour:

- One in-flight request per surface.
- Pause hidden tabs and refresh on visibility restoration.
- Add small random jitter to prevent synchronised requests.
- Back off after failures, show last successful update and a manual retry.
- Return role-scoped DTOs with `Cache-Control: private, no-store`.
- Preserve last known good data with an explicit stale indicator.
- Never refresh an active score form in a way that replaces unsaved edits.

For the first version, keep the existing refresh component on small read-only pages. Introduce the compact endpoint where it materially reduces database and rendering work.

### Revalidation and concurrency

`B/admin/judging/actions.ts:21–26` invalidates four paths for virtually every judging operation, including the public results page. Submission mutations invalidate three paths at `B/admin/submissions/actions.ts:16–20`.

The installed Next.js guide at `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/revalidatePath.md:15–20` also documents broader navigation refresh behaviour.

- Assignments should affect judging management and judge queues.
- Score finalisation should affect the individual evaluation and queue.
- Publication, unpublication and reset should affect public results.
- Draft autosaves should continue avoiding route invalidation.
- Revalidation does not push updates into other staff members' already-open browsers.

Keep atomic `db.batch` operations. Extend the existing revoke CTE pattern at `B/admin/judging/actions.ts:87–92` to manual assignment and reopening, which currently write their audits separately at lines 76–78 and 101–107.

Distribution and final reruns also log proposed assignment counts despite `onConflictDoNothing()`. Record actual inserted counts.

For the already accepted finalist and publication concurrency risks at `docs/plans/dashboard.md:154–162`, retain **one designated judging operator** during the event. A complete multi-admin locking protocol is a poor use of the remaining days unless the operational decision changes.

---

## 5. Testing strategy before rehearsal

The existing tests cover pure logic well. The largest gap is behaviour across authentication, database writes, browser state and concurrent actions.

### Layer 1 — Vitest, December 13–14

Extend existing suites:

| File | Additional coverage |
|---|---|
| `tests/roles.test.ts:4–59` | Staff membership, null and unknown roles, mixed `user,judge`, environment admins, participant denial, removal of help-request grant if discontinued |
| `tests/people.test.ts:36–52` | Demotion revokes staff access, email eligibility, banned users |
| `tests/judging.test.ts:65–223` | Coverage denominator, removed judges, changed track eligibility, new conflicts, unassigned finalists |
| `tests/results.test.ts:14–74` | Publication readiness, missing-score override, immutable snapshot, preview parity |
| `tests/admin-submissions.test.ts:17–34` | Exact review filters and boundary times |
| `tests/csv.test.ts:5–22` | New exports, private-field exclusions and formula safety |

Add pure tests for polling backoff, stale response handling and draft revision transitions if those features ship.

### Layer 2 — Neon-backed integration, December 14–16

Use the existing dev branch or a disposable test branch with isolated fixture IDs. Mock external email delivery. Keep production credentials outside the test harness.

Minimum required cases:

- Participant cannot execute any backstage mutation or download exports.
- Judge cannot read or modify another judge's evaluation.
- Mentor cannot access scores or private judging exports.
- Demoted staff lose access on subsequent requests.
- Magic links go only to eligible accounts.
- Two simultaneous distributions produce unique assignments and accurate audit counts.
- Two competing finalisations preserve the first accepted result.
- Closing scoring rejects subsequent writes.
- Revocation and audit remain atomic.
- Reopened or conflicted assignments cannot silently overwrite valid scores.
- Publication refuses incomplete rounds unless explicitly overridden.
- Reset clears final state and preserves track-round evaluations.
- Review counts match corresponding filtered result sets.

Include a representative fixture of **100 teams, four tracks, 20–30 judges, 200–300 track evaluations and a populated final round**. The documented dev seed currently has only 32 teams and seven judges.

### Layer 3 — Playwright from the shell, December 15–16

A Python Playwright executable is available at `/opt/anaconda3/bin/playwright`. Use its existing Python installation against an authorised preview deployment. No project npm dependency is necessary.

Use separate browser contexts for admin, two judges, mentor and participant.

**Mandatory browser scenarios:**

1. Signed-out, participant and staff redirects without loops.
2. Actual GitHub participant account and invited email staff account.
3. Invite, failed delivery, resend, promotion and demotion.
4. Search, filters, table assignment, correction, unlock and relock.
5. Judge scoring at 390 px, rapid taps, navigation before debounce and retry.
6. Offline during draft save and finalisation, followed by reconnect.
7. Same judge on two devices.
8. Admin closing judging while a phone remains open.
9. Distribution → scoring → finalists → final → preview → publish → unpublish.
10. Signed-out public results contain no scores, notes or private staff data.
11. Projector picks up publication and removal.
12. Rehearsal reset leaves no active final assignments or published winners.

Run a modest concurrent-load smoke test against the dev environment, measuring response latency, failed requests, database query counts and score-save acknowledgement. Test a burst of writes alongside dashboard polling, since isolated page-load benchmarks will miss the most important contention.

### December 17 rehearsal gate

Follow the release procedure already agreed in `docs/plans/dashboard.md:250–258`, including explicit organiser approval for production changes.

Before rehearsal, require:

- Production environment variables and additive migrations verified.
- Real admin, judge and mentor access confirmed.
- Judge tracks and conflict identifiers reviewed.
- One named publication operator and a backup operator.
- Both round exports and a recovery procedure tested.
- AI-disabled submission fallback available.
- Network-loss and two-device tests passed.
- A written rehearsal cleanup checklist including both rounds and test accounts.

Freeze discretionary changes after rehearsal. Reserve December 18 for verified fixes.

---

## 6. Ranked top 10 before December 18

1. **Enforce staff-only access everywhere** — include direct URLs, magic-link delivery, actions, exports and demoted accounts.
2. **Replace both homepages with one operations board** — every role should immediately see its outstanding work and the next required action.
3. **Ship a judging coverage and progress matrix** — expose understaffed teams, unfinished judges, conflicts and orphaned assignments.
4. **Make publication readiness explicit** — reconcile missing scores, coverage, finalist eligibility and audited overrides before announcing winners.
5. **Fix misleading judging state** — separate final preparation, scoring availability and publication status throughout the interface.
6. **Protect score persistence** — narrow autosave queries, test concurrent devices and preserve recoverable drafts through connection failures.
7. **Make submission exceptions actionable** — exact review filters, table gaps, active unlocks and a safe disputed-repo recovery procedure.
8. **Introduce lightweight live updates** — refresh operational information with visibility guards, failure backoff and clear freshness indicators.
9. **Prepare recovery exports and a printed fallback** — retain usable assignment lists, scores and event state outside the live interface.
10. **Rehearse the entire event workflow at realistic scale** — exercise real permissions, mobile judging, connection loss, publication and cleanup before freezing the release.

**Bottom line:** The most valuable redesign is a dashboard that tells each staff member what requires attention, shows whether the underlying information is current, and makes consequential actions difficult to misunderstand. The current stack can deliver that without additional dependencies or a major architectural migration.
