import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Figures } from "@/components/dashboard/Figures";
import { Freshness } from "@/components/dashboard/Freshness";
import { Bars } from "@/components/dashboard/insights/Charts";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Section } from "@/components/dashboard/Section";
import { InviteStaffDialog } from "@/components/dashboard/StaffDialogs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStaff } from "@/lib/access";
import { listPeople } from "@/lib/admin/queries";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { getEventState } from "@/lib/event-state";
import { insightTeams } from "@/lib/insights/queries";
import { staffByRole, staffRolesOf, trackCoverage } from "@/lib/insights/staff";
import { IDLE_MINUTES, idleJudges, judgeStats } from "@/lib/judging/progress";
import { roundEvaluations } from "@/lib/judging/queries";
import { ROLE_LABELS } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Staff & Mentors" };

const ACCESS = "/backstage/staff/access";

export default async function StaffPage() {
  await requireStaff({ user: ["list", "set-role"] });
  const now = new Date();
  const [people, evaluations, teams, state] = await Promise.all([
    listPeople({ q: "", find: false, adminIds: ADMIN_USER_IDS }),
    roundEvaluations("track"),
    insightTeams(),
    getEventState(),
  ]);
  const withRoles = people.map((person) => ({ ...person, staffRoles: staffRolesOf(person, ADMIN_USER_IDS) }));
  const judges = withRoles.filter((person) => person.staffRoles.includes("judge"));
  const mentors = withRoles.filter((person) => person.staffRoles.includes("mentor"));
  const others = withRoles.filter((person) => !person.staffRoles.includes("judge") && !person.staffRoles.includes("mentor"));
  const signedIn = withRoles.filter((person) => person.lastSignIn !== null).length;
  const judgesUnseen = judges.filter((person) => person.lastSignIn === null).length;
  const stats = judgeStats(
    judges.map((judge) => judge.id),
    evaluations,
  );
  const idle = new Set(state.judgingOpen ? idleJudges(evaluations, now).map((row) => row.judgeId) : []);
  const coverage = trackCoverage(withRoles, teams, ADMIN_USER_IDS);
  const tracksOf = (tracks: string[] | null) => (tracks?.length ? tracks.map(trackShort).join(", ") : "All tracks");

  return (
    <>
      <PageHeader title="Overview" meta={`${withRoles.length} staff`} actions={<Freshness seconds={30} renderedAt={now.toISOString()} />} />
      <PageBody>
        <Figures
          items={[
            {
              label: "Staff",
              value: withRoles.length,
              href: ACCESS,
              hint: `${judges.length} judges · ${mentors.length} mentors`,
            },
            {
              label: "Signed in now",
              value: `${signedIn}/${withRoles.length}`,
              badge: <Badge variant="outline">{withRoles.length ? `${Math.round((signedIn / withRoles.length) * 100)}%` : "–"}</Badge>,
              hint: "On at least one device",
            },
            {
              label: "Judges not signed in",
              value: judgesUnseen,
              alert: judgesUnseen > 0,
              href: `${ACCESS}?show=unseen`,
              hint: judgesUnseen ? "Send them a link before judging" : "Every judge is ready",
            },
            {
              label: state.judgingOpen ? `Idle ${IDLE_MINUTES} min` : "Scores per judge",
              value: state.judgingOpen ? idle.size : judges.length ? (evaluations.length / judges.length).toFixed(1) : "–",
              alert: state.judgingOpen && idle.size > 0,
              hint: state.judgingOpen ? "Judges with open teams and no recent save" : "Assignments on average",
            },
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Roles" description="Who holds each role, and how many of them are signed in.">
            <Bars
              data={staffByRole(withRoles, ADMIN_USER_IDS).map((row) => ({ role: row.role, signedIn: row.signedIn, notYet: row.people - row.signedIn }))}
              category="role"
              series={[
                { key: "signedIn", label: "Signed in", color: "var(--chart-1)" },
                { key: "notYet", label: "Not signed in", color: "var(--chart-5)" },
              ]}
              stacked
              horizontal
              empty="No staff yet."
            />
          </Section>
          <Section title="Coverage per track" description="Teams against the judges and mentors who cover them. Staff without tracks count in every track.">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Track</TableHead>
                  <TableHead className="text-right">Teams</TableHead>
                  <TableHead className="text-right">Judges</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Mentors</TableHead>
                  <TableHead className="text-right">
                    <span className="md:hidden">Per judge</span>
                    <span className="hidden md:inline">Teams per judge</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coverage.map((row) => (
                  <TableRow key={row.track}>
                    <TableCell className="font-medium">{row.track}</TableCell>
                    <TableCell className="num text-right">{row.teams}</TableCell>
                    <TableCell className="num text-right">{row.judges}</TableCell>
                    <TableCell className="num hidden text-right md:table-cell">{row.mentors}</TableCell>
                    <TableCell className="text-right">
                      {row.teamsPerJudge === null ? (
                        <Badge variant={row.teams ? "destructive" : "outline"}>{row.teams ? "No judge" : "–"}</Badge>
                      ) : (
                        <span className="num">{row.teamsPerJudge.toFixed(1)}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </div>
        <Section
          title="Judges"
          meta={judges.length}
          description="Sign-in and scoring progress in the track round."
          action={
            <Link href={`${ACCESS}?show=unseen`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Not signed in
            </Link>
          }
        >
          {judges.length === 0 ? (
            <EmptyLine>No judges yet. Invite them from Access.</EmptyLine>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Judge</TableHead>
                  <TableHead className="hidden md:table-cell">Tracks</TableHead>
                  <TableHead>Signed in</TableHead>
                  <TableHead className="text-right md:w-44 md:text-left">Scored</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Last activity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {judges.map((judge) => {
                  const mine = stats.get(judge.id);
                  return (
                    <TableRow key={judge.id}>
                      <TableCell className="max-w-36 truncate sm:max-w-64">
                        <span className="font-medium">{judge.name || judge.email}</span>
                        {judge.githubLogin ? <span className="ml-2 hidden font-mono text-xs text-muted-foreground md:inline">@{judge.githubLogin}</span> : null}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">{tracksOf(judge.tracks)}</TableCell>
                      <TableCell>{judge.lastSignIn ? <RelativeTime date={judge.lastSignIn} now={now} /> : <Badge variant="destructive">Not signed in</Badge>}</TableCell>
                      <TableCell>
                        {mine && mine.assigned > 0 ? (
                          <div className="flex items-center justify-end gap-2 md:justify-start">
                            <Progress value={(mine.done / mine.assigned) * 100} className="hidden w-20 md:flex" aria-label={`${judge.name} scored`} />
                            <span className="num text-muted-foreground">
                              {mine.done}/{mine.assigned}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">No teams</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden text-right md:table-cell">
                        {idle.has(judge.id) ? <Badge variant="destructive">Idle</Badge> : null}{" "}
                        <span className="text-muted-foreground">{mine?.lastActivity ? <RelativeTime date={mine.lastActivity} now={now} /> : "–"}</span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Mentors" meta={mentors.length} description="Who teams can ask for help, by track.">
            {mentors.length === 0 ? (
              <EmptyLine>No mentors yet.</EmptyLine>
            ) : (
              <Table>
                <TableBody>
                  {mentors.map((mentor) => (
                    <TableRow key={mentor.id}>
                      <TableCell className="max-w-56 truncate font-medium">{mentor.name || mentor.email}</TableCell>
                      <TableCell className="text-muted-foreground">{tracksOf(mentor.tracks)}</TableCell>
                      <TableCell className="text-right">{mentor.lastSignIn ? <RelativeTime date={mentor.lastSignIn} now={now} /> : <Badge variant="outline">Not signed in</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
          <Section title="Crew & organisers" meta={others.length} description="Everyone else on the team." action={<InviteStaffDialog />}>
            {others.length === 0 ? (
              <EmptyLine>Nobody else yet.</EmptyLine>
            ) : (
              <Table>
                <TableBody>
                  {others.map((person) => (
                    <TableRow key={person.id}>
                      <TableCell className="max-w-56 truncate font-medium">{person.name || person.email}</TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {person.staffRoles.map((role) => (
                            <Badge key={role} variant={role === "admin" ? "default" : "secondary"}>
                              {ROLE_LABELS[role]}
                            </Badge>
                          ))}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{person.lastSignIn ? <RelativeTime date={person.lastSignIn} now={now} /> : <Badge variant="outline">Not signed in</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        </div>
      </PageBody>
    </>
  );
}
