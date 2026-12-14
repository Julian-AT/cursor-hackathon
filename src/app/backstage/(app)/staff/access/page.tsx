import { KeyRoundIcon, SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { InviteStaffDialog, PersonMenu } from "@/components/dashboard/StaffDialogs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStaff } from "@/lib/access";
import { listPeople } from "@/lib/admin/queries";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { effectiveRoles, ROLE_LABELS, STAFF_ROLES } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Access" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AccessPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireStaff({ user: ["list", "set-role"] });
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const show = params.show === "find" || params.show === "unseen" ? params.show : "staff";
  const find = show === "find";
  const listed = find && !q ? [] : await listPeople({ q, find, adminIds: ADMIN_USER_IDS });
  const neverSignedIn = (person: (typeof listed)[number]) => person.lastSignIn === null;
  const isJudge = (person: (typeof listed)[number]) => effectiveRoles(person.role, person.id, ADMIN_USER_IDS).includes("judge");
  const unseen = find ? 0 : listed.filter((person) => isJudge(person) && neverSignedIn(person)).length;
  const people = show === "unseen" ? listed.filter((person) => isJudge(person) && neverSignedIn(person)) : listed;
  const now = new Date();
  const href = (tab: "staff" | "find" | "unseen") => {
    const query = new URLSearchParams({ ...(q ? { q } : {}), ...(tab === "staff" ? {} : { show: tab }) }).toString();
    return `/backstage/staff/access${query ? `?${query}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Access"
        meta={find ? null : `${listed.length} staff`}
        actions={<InviteStaffDialog />}
        tabs={[
          { href: href("staff"), label: "Staff", active: show === "staff" },
          { href: href("unseen"), label: "Judges not signed in", active: show === "unseen", count: find ? undefined : unseen },
          { href: href("find"), label: "Find account", active: find },
        ]}
      />
      <PageBody>
        {show === "staff" ? (
          <Alert>
            <KeyRoundIcon />
            <AlertTitle>This list is who can sign in to Backstage</AlertTitle>
            <AlertDescription className="text-pretty">
              Invite someone by email to add them; they get a sign-in link. Change roles and tracks, or remove access, from the row menu. Participants sign in with GitHub
              and never need to be listed.
            </AlertDescription>
          </Alert>
        ) : null}
        <form action="/backstage/staff/access" className="sm:w-80">
          {show === "staff" ? null : <input type="hidden" name="show" value={show} />}
          <InputGroup className="h-8">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput type="search" name="q" defaultValue={q} aria-label="Search people" placeholder="Name or email" />
          </InputGroup>
        </form>

        {people.length === 0 ? (
          <EmptyLine>{q ? "Nobody matches." : find ? "Search by name or email to give an existing account a role." : show === "unseen" ? "Every judge has signed in." : "No staff yet."}</EmptyLine>
        ) : (
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Name</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead className="hidden md:table-cell">Tracks</TableHead>
                  <TableHead className="hidden md:table-cell">GitHub</TableHead>
                  <TableHead className="hidden md:table-cell" title="Signed in on some device right now (since)">
                    Signed in
                  </TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {people.map((person) => {
                  const envAdmin = ADMIN_USER_IDS.includes(person.id);
                  const roles = effectiveRoles(person.role, person.id, ADMIN_USER_IDS);
                  const staffRoles = STAFF_ROLES.filter((role) => roles.includes(role));
                  return (
                    <TableRow key={person.id}>
                      <TableCell className="max-w-40 pl-4 sm:max-w-64 md:max-w-80">
                        <div className="flex min-w-0 flex-col md:flex-row md:items-baseline md:gap-2">
                          <span className="truncate font-medium">{person.name || "—"}</span>
                          <span className="truncate text-xs text-muted-foreground md:text-sm">{person.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {staffRoles.length ? (
                            staffRoles.map((role) => (
                              <Badge key={role} variant={role === "admin" ? "default" : "secondary"}>
                                {ROLE_LABELS[role]}
                              </Badge>
                            ))
                          ) : (
                            <Badge variant="outline">Participant</Badge>
                          )}
                          {envAdmin ? (
                            <Badge variant="outline" title="Admin through server config (ADMIN_USER_IDS)">
                              config
                            </Badge>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {staffRoles.length === 0 ? "" : person.tracks?.length ? person.tracks.map(trackShort).join(", ") : "All"}
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">{person.githubLogin ? `@${person.githubLogin}` : ""}</TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {person.lastSignIn ? <RelativeTime date={person.lastSignIn} now={now} /> : staffRoles.length ? <Badge variant="outline">Not signed in</Badge> : ""}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <PersonMenu
                          userId={person.id}
                          name={person.name || person.email}
                          roles={staffRoles}
                          tracks={person.tracks ?? []}
                          githubLogin={person.githubLogin}
                          staff={staffRoles.length > 0}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </PageBody>
    </>
  );
}
