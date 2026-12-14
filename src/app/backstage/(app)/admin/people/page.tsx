import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { InviteStaffDialog, PersonMenu } from "@/components/dashboard/StaffDialogs";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStaff } from "@/lib/access";
import { listPeople } from "@/lib/admin/queries";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { effectiveRoles, ROLE_LABELS, STAFF_ROLES } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "People" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function PeoplePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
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
    return `/backstage/admin/people${query ? `?${query}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="People"
        meta={find ? null : `${listed.length} staff`}
        actions={<InviteStaffDialog />}
        tabs={[
          { href: href("staff"), label: "Staff", active: show === "staff" },
          { href: href("unseen"), label: "Judges not signed in", active: show === "unseen", count: find ? undefined : unseen },
          { href: href("find"), label: "Find account", active: find },
        ]}
      />
      <PageBody className="gap-4">
        <form action="/backstage/admin/people" className="sm:w-80">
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
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-0">Name</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Tracks</TableHead>
                <TableHead>GitHub</TableHead>
                <TableHead title="Signed in on some device right now (since)">Signed in</TableHead>
                <TableHead className="pr-0 text-right">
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
                  <TableRow key={person.id} className="h-10">
                    <TableCell className="max-w-80 truncate pl-0">
                      {person.name || "—"}
                      <span className="ml-2 text-muted-foreground">{person.email}</span>
                    </TableCell>
                    <TableCell>
                      {staffRoles.length ? staffRoles.map((role) => ROLE_LABELS[role]).join(", ") : <span className="text-muted-foreground">Participant</span>}
                      {envAdmin ? (
                        <span className="ml-1 text-muted-foreground" title="Admin through server config (ADMIN_USER_IDS)">
                          ·&nbsp;config
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {staffRoles.length === 0 ? "" : person.tracks?.length ? person.tracks.map(trackShort).join(", ") : "All"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{person.githubLogin ? `@${person.githubLogin}` : ""}</TableCell>
                    <TableCell className={person.lastSignIn || staffRoles.length === 0 ? "text-muted-foreground" : "text-foreground"}>
                      {person.lastSignIn ? <RelativeTime date={person.lastSignIn} now={now} /> : staffRoles.length ? "No" : ""}
                    </TableCell>
                    <TableCell className="pr-0 text-right">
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
        )}
      </PageBody>
    </>
  );
}
