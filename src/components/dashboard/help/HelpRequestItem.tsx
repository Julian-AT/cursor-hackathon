import { MapPinIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { HelpRow } from "@/lib/help/queries";
import { firstName, isOverdue, waitLabel } from "@/lib/help/rules";
import { trackShort } from "@/lib/tracks";

interface HelpRequestItemProps {
  request: HelpRow;
  now: Date;
  /** Waiting shows how long it has waited; claimed and done who has it and since when. */
  stage: "waiting" | "claimed" | "done";
  actions?: ReactNode;
}

/** One request: team, track and where they sit, what they're stuck on, and its time. */
export function HelpRequestItem({ request, now, stage, actions }: HelpRequestItemProps) {
  const where = [request.tableLabel ? `Table ${request.tableLabel}` : null, request.location].filter(Boolean).join(" · ");
  const overdue = stage === "waiting" && isOverdue(request.createdAt, now);
  return (
    <Item variant="outline" role="listitem" className="items-start">
      <ItemContent className="min-w-0 basis-60">
        <ItemTitle className="w-full flex-wrap">
          <Link href={`/backstage/admin/submissions/${request.submissionId}`} className="min-w-0 truncate hover:underline">
            {request.teamName ?? request.repoFullName}
          </Link>
          <Badge variant="outline">{trackShort(request.track)}</Badge>
        </ItemTitle>
        <ItemDescription className="line-clamp-none break-words text-foreground">{request.message}</ItemDescription>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {where ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="break-words">{where}</span>
            </span>
          ) : null}
          {stage === "claimed" && request.claimedAt ? (
            <span>
              {firstName(request.mentorName)} · claimed <RelativeTime date={request.claimedAt} now={now} />
            </span>
          ) : null}
          {stage === "done" && request.closedAt ? (
            <span>
              {firstName(request.mentorName)} · done <RelativeTime date={request.closedAt} now={now} />
            </span>
          ) : null}
        </p>
      </ItemContent>
      <ItemActions className="ml-auto flex-wrap justify-end">
        {stage === "waiting" ? (
          <Badge variant={overdue ? "destructive" : "secondary"} className="num" title="Waiting since it was asked">
            {waitLabel(request.createdAt, now)}
          </Badge>
        ) : null}
        {actions}
      </ItemActions>
    </Item>
  );
}
