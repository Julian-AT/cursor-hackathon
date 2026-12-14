"use client";

import { ActionButton } from "@/components/dashboard/Actions";
import { claimHelp, finishHelp, releaseHelp } from "@/app/backstage/(app)/help/actions";

export function ClaimButton({ id }: { id: string }) {
  return (
    <ActionButton action={() => claimHelp(id)} variant="default">
      Claim
    </ActionButton>
  );
}

/** Done, and Release to put it back in the queue. */
export function ClaimedActions({ id }: { id: string }) {
  return (
    <span className="inline-flex items-start gap-2">
      <ActionButton action={() => releaseHelp(id)} variant="ghost">
        Release
      </ActionButton>
      <ActionButton action={() => finishHelp(id)} variant="default">
        Done
      </ActionButton>
    </span>
  );
}
