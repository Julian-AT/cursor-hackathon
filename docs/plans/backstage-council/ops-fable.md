# Backstage: event-operations review

What the dashboard does today is read from the code and screenshots unless tagged *(inferred)* or *(unverified)*. Timings and judge behaviour are my inference from running events. Nothing was run or changed.

## The constraint everything hangs on

- **Two hours for all judging.** The public schedule (`HowItWorks.tsx`) has build end and "Judging and food" at 18:00, "Winners and demos" at 20:00.
- **Back-plan** *(inferred)*: brief and distribute 18:00–18:10, track round 18:10–19:05, finalist pick 19:05–19:15, final 19:15–19:50, publish 19:50.
- **Throughput.** At 5 minutes per table a judge covers 11–12 teams in the track round:

| Teams | 2 judges per team | 3 judges per team |
|---|---|---|
| 80 | 160 evaluations, 14 judges | 240 evaluations, 20 judges |
| 100 | 200 evaluations, 17 judges | 300 evaluations, 25 judges |

- **Judge count is still open in the plan.** With fewer judges than this, settle on 2 per team now.
- **Precondition zero: nothing is released.** Production still needs the three env vars, migrations 0001–0005, the merge and the real invites. Anything new must be on production by Dec 16 to be rehearsed on Dec 17, so my top 10 avoids migrations.

## 1. Run-of-show walk-through

**Dec 14–17, preparation**
- Need: about 50 staff invited, proof each can sign in on the phone they will use, a clean production after rehearsal.
- Today: one invite per dialog. The invite email is only a link that works once for 15 minutes, with no role, time or place. People shows no sign-in state.
- Gap: no track-round reset (only "Reset the final"; track assignments are revoked one row at a time). Test submissions cannot be taken out of judging.

**08:00–12:00, setup, doors, team formation**
- Need: desk and volunteers know the schedule, Wi-Fi and contacts; teams become visible as they form.
- Today: nothing for desk staff and no volunteer role. The database only knows a team once someone picks a repo in `/submit`.
- Gap: there is no denominator, so "who is missing" cannot be computed. Leave check-in in Luma *(assumed)*. Process fix: the MC asks every team at 12:00 to start its draft.

**12:00–17:00, build**
- Need: mentors know who they are talking to; volunteers put a table on every team.
- Today:
  - A mentor sees four stat cards and Results. Every submissions page requires `correct`, so mentors and judges cannot open a single team.
  - Table labels are admin-only, on the detail page, one team at a time.
  - Labels are free text with no normalising or duplicate check (seed shows "D 21" and "T 99999999999999").
  - Neither overview refreshes itself.
- Gap: table assignment is the largest unowned job of the day, and it gates judging because the judge queue is sorted by table.

**17:00–18:00, deadline rush**
- Need: countdown, which drafts are stuck and where they sit, fast unlock, an extension for everyone if Wi-Fi, GitHub or OpenAI fails.
- Today:
  - "Closes in 4d 22h" is rendered once.
  - The "To review" counters link to lists that are not filtered to the count: "6 without a table" opens all 25 handed-in teams.
  - Drafts show no completeness. Unlock is per team on the detail page.
  - The deadline is a constant in `site.ts`, and the AI kill switch is an env var that needs a redeploy.
- Gap: no bulk extension and no walkable list of stuck teams.

**18:00–18:10, switch to judging**
- Works: Open judging and Distribute are two clicks.
- Gap: no preflight. Distribute hands teams to every account with the judge role, present or not. The header says "Track round" in every phase.

**18:10–19:05, track round**
- Judge, on a phone, standing:
  - Works: queue by table, status badges, autosave with Retry, the form itself (about 2.5 screens, 44 px targets).
  - Sign-in lands on Overview; the queue is two taps away every time.
  - After Finalize nothing moves: back, scroll, pick the next team, across roughly 250 evaluations.
  - The queue never refreshes, so "judging is closed" stays until a manual reload.
  - No "team is not at the table" and no "I know this team".
- Admin, on a laptop:
  - Works: "Evaluations final" and "Teams fully scored", 15 s refresh.
  - One flat list of every assignment (49 rows in seed, 200–300 on the day) cannot answer "which judge is behind" or "which teams have no score". No ETA.
  - A no-show judge means: remove the role in People, Distribute again, then revoke each orphan row by hand. Until then those rows count in "Final 1/3" and in the publish gate.
- Teams: food also starts at 18:00, so judges will find empty tables *(inferred)*.

**19:05–19:15, finalist pick**
- Works: ranking with "Final 1/2", tie-aware "top N per track".
- The fill takes teams ranked on one of two scores without warning (seed: Chemistry's top four all sit on 1/2).
- Ranking is a raw average while judges see different teams. Judge means span 49%–88% in seed, so the draw of judges decides close calls.
- From a ranking row, the team page shows answers but not its judges or scores.

**19:15–19:50, final**
- Works: every judge × every finalist in one click.
- Judges only see the final after a reload, and its order follows table label, not pitch order.
- Track-round scores stay editable while judging is open (`scorable` has no round check), so a track winner can change after finalists are named.
- The stat cards on the Final tab still count the track round.

**19:50–21:30, publish, ceremony, after**
- Works: publish gate, snapshot, unpublish, audit, evaluations CSV.
- No preview of what will publish.
- Publishing puts everything on public `/results` at once, and that page refreshes every 30 s, so a projector parked there reveals all winners together.
- A tie at rank 1 publishes two track winners. Members appear as GitHub handles.
- Nothing for the MC, and no teams export for prizes or sponsors.

## 2. Feature proposals

"Mig" means a migration, which needs your go and a production run before the rehearsal. Everything else uses existing columns, `event_state` keys, roles in code or the `session` table.

| # | Feature | For | When | Value | Effort | Depends on |
|---|---|---|---|---|---|---|
| 1 | **Now page** per role, replacing Overview and Admin: clock, phase, countdown, attention list of non-zero items, auto-refresh | all staff | all day | critical | M | 2, 7 |
| 2 | **Derived phase and preflight**: phase computed from the deadline, `judgingOpen`, `finalStartedAt`, `results`; each step lists what blocks it | admin | 17:45–20:00 | critical | M | none |
| 3 | **Staff notice**: one pinned line on every page, including the score page | admin to all | 17:45–20:00 | high | S | `event_state` key |
| 4 | **Run-of-show and info card**: staff schedule with now/next, Wi-Fi, rooms, contacts | crew, mentors, judges | all day | medium | S | content in the database, not in code (the repo is on GitHub) |
| 5 | **Team directory for all staff**, read-only, phone-first: search by name, login or table | all | all day | high | S–M | role-gated fields |
| 6 | **Table entry at scale**: normalise labels, warn on duplicates, inline edit, sweep mode (type table, pick team, next) | crew, admin | 12:30–17:45 | critical | M | 32 |
| 7 | **Filters that match the counters**: no table, analysis failed, unlocked, fewer than k judges | admin | 17:00–18:10 | high | S | open finding M7 |
| 8 | **Draft completeness**: "5/7 answered · analysis running · 17:42 · B12", least complete first | admin, crew | 17:15–18:00 | high | S–M | 6 |
| 9 | **Withdraw from judging and restore**, audited | admin | 18:00, rehearsal | critical | S–M | an `event_state` list avoids touching `submission.status` |
| 10 | **Team page shows its judges and scores**; unlock from the list row with a reason | admin | 18:00–19:50 | medium | S | none |
| 11 | **Possible-duplicate flag**: a submitter who appears in another team's teammates | admin | 17:30–18:05 | medium | S | none |
| 12 | **Release a repo** claimed by the wrong account | admin | 12:00–18:00 | medium | S–M | open finding C3 |
| 13 | **Bulk unlock**: all drafts or everyone, 10/15/30 min, reason required | admin | 17:50–18:15 | critical | S | existing `reopenedUntil`; no `/submit` change |
| 14 | **Venue screen**, public, counts only: countdown, "62 teams handed in", notice | AV desk | 12:00–20:00 | medium | S–M | 3 |
| 15 | **AI switch and health line** in the dashboard: failed analyses and email sends in the last 10 min | admin | 12:00–18:00 | medium | S–M | touches the analyze route |
| 16 | **Judge presence**: tick who is here at the briefing; Distribute uses only those | admin | 17:30–18:05 | critical | S–M | `event_state` list |
| 17 | **Judge board**: per judge assigned, final, left, last score time; "Release open teams" reassigns in one click | head judge | 18:10–19:05 | critical | M | 16 |
| 18 | **Coverage and pace**: per team 0/k to k/k, projected end against target, and the throughput sum before opening | head judge | 18:00–19:05 | critical | S–M | none |
| 19 | **Freeze the track round when the final starts** | admin | 19:15–19:50 | critical | S | none |
| 20 | **Finalist picker guards**: mark teams not fully scored, confirm before filling them, calibration beside the picker | admin | 19:05 | high | S | none |
| 21 | **Judge-adjusted ranking** as a second column, flagging teams whose rank flips at the cut | head judge | 19:05 | high | M | your format decision |
| 22 | **Pitch order**: reorder finalists; the judges' final queue and MC sheet follow it | admin, MC, judges | 19:15 | high | S | `finalists` is already an ordered array |
| 23 | **Final matrix**: finalists × judges, missing cells highlighted | head judge | 19:15–19:50 | medium | S–M | none |
| 24 | **Land judges on their queue**; no sidebar on phones | judge | every sign-in | critical | S | none |
| 25 | **Finalize, then next team**; "Next up" pinned, done collapsed | judge | 18:10–19:50 | critical | S | none |
| 26 | **Queue auto-refresh and state line** ("Final started: 6 teams") | judge | 18:05, 19:15 | critical | S | existing `AutoRefresh` |
| 27 | **"Team not here" and "I know this team"**: absent goes to the end and shows on coverage; recusal releases the assignment, audited | judge | 18:10–19:05 | high | M | 18 |
| 28 | **Judge guide**: criteria with anchors for 3, 6, 9; time budget on the queue | judge | briefing, track round | high | S | replaces the Criteria tab |
| 29 | **Results preview and MC sheet**: exactly what will publish, with pitch line and table, printable | admin, MC | 19:50 | high | S | none |
| 30 | **Staged reveal view**, admin-only: track winners, then 3rd, 2nd, 1st; publish to `/results` afterwards | MC, AV | 20:00 | high | M | 29 |
| 31 | **Tie rule at rank 1**, with a manual pick in the snapshot | admin | 19:50 | medium | S | your decision |
| 32 | **Crew role** for desk and floor volunteers: directory, table labels, notice, run-of-show | crew | all day | high | S | roles are code |
| 33 | **Staff-only shell**: the layout requires a staff role, participants go to `/submit`, sign-in is email-first | all | always | critical | S | none |
| 34 | **Readiness column in People**: signed in now and on which device (from `session`), filter "judges not signed in" | admin | Dec 16–18 | high | S | none |
| 35 | **Invite email that briefs** (role, time, place, "sign in on the phone you will score with"); bulk paste for invites | admin | Dec 15–16 | high / nice | S / M | none |
| 36 | **Desk sign-in QR**: admin shows a one-time code, the phone scans it, no email involved | admin, desk | 16:30–18:05 | high | M | security review |
| 37 | **Mentor rounds**: "visited" tap and a short note per team; teams nobody has visited, per track | mentor | 12:30–17:00 | high for mentors | M | Mig |
| 38 | **Requests queue** for help and incidents, logged by staff | mentor, desk | 12:00–18:00 | medium | L | Mig; cut unless there is no chat channel |
| 39 | **Paper fallback**: printable sheet per judge, and "enter scores for judge X", audited | head judge | if the network fails | high | S + M | none |
| 40 | **Exports**: teams CSV with members, table, repo, demo, submitter email | admin | 18:05, 19:05, 20:30 | high | S | none |
| 41 | **Reset track round**: bulk revoke into one audit row, like `resetFinal` | admin | Dec 17 evening | critical | S | none |

Not worth building for this event:
- **Check-in:** Luma does it *(assumed)*, and the database has no attendee list.
- **Graphic table map:** a sorted table list does the job.
- **Participant help intake:** participants are out of the dashboard, and a public form is a new spam surface five days out.
- **Email broadcast to drafts:** the MC and the venue screen reach the room faster.
- **Staff chat.**

## 3. Remove or simplify

The "messy" feeling has an operational cause: every page opens with four equal cards, and none says what needs doing now.

**Participant-facing**
- The open door: `requireViewer()` in the layout takes no permission, so any GitHub user signed in on `/submit` reaches the shell.
- The "Your submission" nav item, stat card and "Your project" card.
- "Participants use GitHub" and GitHub as the primary button. Keep GitHub as a secondary option, because it is the only sign-in that does not depend on Resend.
- `help: ["request"]` on the `user` role, the "Participant" label, plan slice 7 and the participant half of slice 6.
- `/backstage/results` before publishing for anyone but admins. Public `/results` stays.

**Noise for staff**
- Overview and Admin as two pages with the same per-track list.
- Cards that carry no decision: "Tracks 4", "Your access", "Judges 7", the greeting.
- "Recent changes" on the home page; give it an Activity page.
- Criteria as a control-room tab, and calibration at the bottom of Ranking.
- Track-round cards on the Final tab, the hard-coded "Track round" header, and a "CSV" button that does not name its round.
- Reopen and Revoke on every row of a 250-row table; move them inside the judge and coverage rows.
- The "via ADMIN_USER_IDS" badge, and the "Everyone" tab (keep it as a search for promoting a GitHub account).
- A "Correct" pencil on every answer; one "Edit answers" switch is enough.

## 4. Roles and access

| Role | Device | First screen | Must never see |
|---|---|---|---|
| Admin (one named judging operator plus a backup) | laptop at the desk, phone on the floor | Now page with the attention list | nothing withheld |
| Judge | own phone | own queue, "Next up" on top | other judges' scores and notes, ranking, calibration, mentor notes, People, audit |
| Mentor | phone or laptop | team directory filtered to their tracks | scores, ranking, results before publishing, emails |
| Crew (new) | phone | run-of-show and notice, then the directory | scores, ranking, results before publishing, People, unlock, correct |
| Participant | none | redirected to `/submit` | all of backstage |

- **A crew role is needed.** Today the only way to let a volunteer set a table is to make them admin, which also lets them publish results and change roles.
- **No MC or sponsor role.** The MC gets the printed sheet; sponsor judges are judges.
- **Judge plus mentor on one account** exists in seed. A mentor who coached a team should not score it, and the GitHub-login conflict check cannot know that. That is the case for the recusal button.

## 5. Risks on the day

1. **A judge cannot sign in at 18:05.**
   - Why: links work once, last 15 minutes and depend on Resend. A mail scanner that pre-opens the link burns it, because tokens are consumed on the first GET.
   - Mitigation: everyone signs in by Thursday on their scoring phone (sessions last 7 days); readiness column; "Send link" at the desk; the QR.
   - Fallback *(unverified)*: GitHub sign-in, then set the role. With the same email as an unused invite, linking looks refused (`requireLocalEmailVerified`). With a different email it creates a second account with no assignments. Rehearse both.
2. **Judge no-show or slow.** Presence, judge board, release, pace. Agree a rule in advance: at 19:05 rank on what is final, which the code already supports.
3. **Tables missing, duplicated or wrong at 18:00.** Sweep mode, duplicate warning, preflight. Fallback: the MC asks teams to hold up their table card.
4. **Wi-Fi collapses during judging.** Judges go on mobile data, and the form already retries. The product has no fallback today, because only a judge's own session can write their scores. The real fallback is to print assignments from the CSV at 18:05, score on paper, then use proposal 39 or a spreadsheet with the weights.
5. **Submissions fail near the deadline.** Bulk unlock. Fallback: redeploy with `SUBMISSION_AI_DISABLED=1`; time that redeploy at the rehearsal.
6. **A track winner changes after finalists are named.** Freeze (19).
7. **Winners revealed early or wrongly.** Preview, staged reveal, projector kept off `/results`. Unpublish exists.
8. **Close calls decided by the draw of judges.** Anchors, adjusted column, calibration beside the picker. Fallback: three judges revisit the top three per track.
9. **Test data in the real ranking.** Withdraw, reset track round, and a Neon branch of production before the rehearsal as a restore point.
10. **Empty tables during food.** Absent flag, plus a process rule that one member stays until every judge has been.
11. **Vercel or Neon down.** CSV snapshots saved locally at 18:05, 19:05 and 19:50.
12. **Email cap.** Resend's plan limits are unverified; 50 staff requesting links on Friday could hit a daily cap.
13. **One operator, one laptop.** A backup admin already signed in on a second device, a charger and a hotspot.

## 6. If we only do 10 things before Dec 18

1. **Table entry at scale with a crew role (6, 32).** Judging cannot start without tables, and today that is 100 detail-page edits by admins only.
2. **Judge phone flow (24, 25, 26).** It removes two to three taps from each of about 250 evaluations and makes the final visible without a reload.
3. **Presence, judge board, coverage and pace (16, 17, 18).** The flat list cannot show who is behind, and a no-show currently blocks publishing.
4. **Now page with derived phase and preflight (1, 2, 7).** One operator needs one ordered checklist between 17:45 and 20:00.
5. **Freeze the track round and guard the finalist picker (19, 20).** Otherwise a track winner can change after finalists are named, and a half-scored team can be filled in as top.
6. **Bulk unlock (13).** It is the only deadline extension that needs no redeploy.
7. **Staff-only shell with a team directory (33, 5).** It carries out your decision and gives mentors and crew something to open.
8. **Withdraw and reset track round (9, 41).** Test and duplicate entries otherwise get judges, and the rehearsal leaves production dirty.
9. **Readiness column and a briefing invite email (34, 35).** A judge who cannot sign in at 18:05 is a lost judge.
10. **Results preview, MC sheet and staged reveal (29, 30).** Publishing today reveals everything at once, in handles.

Next if time allows: 3, 28, 40, the print half of 39, and 27. Waiting on your decision: 21, 31, 37.

## Questions for the organiser

1. How many judges are confirmed, and is it 2 or 3 per team?
2. What is the final format: stage pitches, how many finalists, and can a track winner also place overall?
3. Are tables physically numbered by track zone, and who records them? Teams entering their table in `/submit` (one extra question) is the most reliable option, but it changes `/submit`; the alternative is volunteers in backstage.
4. Does a tie at first place in a track mean two winners or a tie-break?
5. Where does staff talk on the day? That decides whether the requests queue is worth a migration.
6. Are close calls decided on raw averages or judge-adjusted ones?

## Code references

- `/Users/julianschmidt/Developer/cursor-hackathon/src/components/sites/verity/HowItWorks.tsx`: public schedule
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/layout.tsx`: layout with no role check
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/admin/page.tsx`: unfiltered "To review" links
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/admin/submissions/actions.ts`: per-team unlock and table label
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/judging/actions.ts`: `scorable`, no round freeze, own evaluation only
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/judging/page.tsx`: judge queue, no auto-refresh
- `/Users/julianschmidt/Developer/cursor-hackathon/src/lib/judging/queries.ts`: `listJudges`, `roundEvaluations` without a role filter
- `/Users/julianschmidt/Developer/cursor-hackathon/src/app/backstage/(app)/admin/judging/actions.ts`: distribute, publish gate, `resetFinal`
- `/Users/julianschmidt/Developer/cursor-hackathon/src/lib/auth.ts`: 15-minute magic link, no session config
- `/Users/julianschmidt/Developer/cursor-hackathon/src/lib/site.ts`: deadline constant
