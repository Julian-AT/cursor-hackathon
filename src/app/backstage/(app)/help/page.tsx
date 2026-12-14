import type { Metadata } from "next";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Freshness } from "@/components/dashboard/Freshness";
import { ClaimButton, ClaimedActions } from "@/components/dashboard/help/HelpActions";
import { HelpRequestItem } from "@/components/dashboard/help/HelpRequestItem";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Section } from "@/components/dashboard/Section";
import { Segmented } from "@/components/dashboard/Segmented";
import { ItemGroup } from "@/components/ui/item";
import { requireStaff } from "@/lib/access";
import { activeHelpRequests, recentlyDoneHelpRequests, staffTracks } from "@/lib/help/queries";
import { HELP_OVERDUE_MINUTES, isOverdue, matchesQueueFilter, parseQueueFilter, queueSegments } from "@/lib/help/rules";

export const metadata: Metadata = { title: "Help queue" };

const BASE = "/backstage/help";

export default async function HelpQueuePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireStaff({ help: ["handle"] });
  const admin = viewer.roles.includes("admin");
  const [active, done, tracks] = await Promise.all([activeHelpRequests(), recentlyDoneHelpRequests(), staffTracks(viewer.id)]);
  const filter = parseQueueFilter((await searchParams).show, tracks);
  const now = new Date();

  const open = active.filter((request) => request.status === "open");
  const waiting = open.filter((request) => matchesQueueFilter(request.track, filter, tracks));
  const mine = active.filter((request) => request.status === "claimed" && request.mentorId === viewer.id);
  const others = active.filter((request) => request.status === "claimed" && request.mentorId !== viewer.id);
  const overdue = open.filter((request) => isOverdue(request.createdAt, now)).length;
  const segments = queueSegments(
    open.map((request) => request.track),
    tracks,
  );

  return (
    <>
      <PageHeader
        title="Help queue"
        meta={`${open.length} waiting${overdue ? ` · ${overdue} over ${HELP_OVERDUE_MINUTES} min` : ""}`}
        actions={<Freshness seconds={15} renderedAt={now.toISOString()} />}
      />
      <PageBody>
        {mine.length > 0 ? (
          <Section title="Mine" meta={mine.length} description="Teams you're helping. Mark them done when you leave, or release them back to the queue.">
            <ItemGroup>
              {mine.map((request) => (
                <HelpRequestItem key={request.id} request={request} now={now} stage="claimed" actions={<ClaimedActions id={request.id} />} />
              ))}
            </ItemGroup>
          </Section>
        ) : null}
        <Section title="Waiting" meta={waiting.length === open.length ? open.length : `${waiting.length} of ${open.length}`} description="Oldest first. Claim one and the team sees you're on the way.">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Track"
              items={segments.map((segment) => ({ href: `${BASE}?show=${encodeURIComponent(segment.filter)}`, label: segment.label, count: segment.count, active: segment.filter === filter }))}
            />
            {waiting.length === 0 ? (
              <EmptyLine>{open.length === 0 ? "Nobody is waiting." : "Nobody is waiting here; other tracks have requests."}</EmptyLine>
            ) : (
              <ItemGroup>
                {waiting.map((request) => (
                  <HelpRequestItem key={request.id} request={request} now={now} stage="waiting" actions={<ClaimButton id={request.id} />} />
                ))}
              </ItemGroup>
            )}
          </div>
        </Section>
        {others.length > 0 ? (
          <Section title="With a mentor" meta={others.length} description={admin ? "Claimed by others. Release one if its mentor got stuck elsewhere." : "Claimed by other mentors."}>
            <ItemGroup>
              {others.map((request) => (
                <HelpRequestItem key={request.id} request={request} now={now} stage="claimed" actions={admin ? <ClaimedActions id={request.id} /> : null} />
              ))}
            </ItemGroup>
          </Section>
        ) : null}
        <Section title="Recently done" meta={done.length || undefined} description="Closed in the last three hours.">
          {done.length === 0 ? (
            <EmptyLine>Nothing closed yet.</EmptyLine>
          ) : (
            <ItemGroup>
              {done.map((request) => (
                <HelpRequestItem key={request.id} request={request} now={now} stage="done" />
              ))}
            </ItemGroup>
          )}
        </Section>
      </PageBody>
    </>
  );
}
