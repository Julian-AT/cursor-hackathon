import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item";
import type { ScoredTeam, Versus } from "@/lib/judging/my-stats";
import { trackShort } from "@/lib/tracks";

const VERSUS: Record<Versus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  higher: { label: "Higher", variant: "default" },
  lower: { label: "Lower", variant: "secondary" },
  "in line": { label: "In line", variant: "outline" },
};

/** My final scores per team, linking back to the score sheet; a direction badge once comparisons are revealed. */
export function ScoredTeamList({ teams }: { teams: ScoredTeam[] }) {
  if (teams.length === 0) return <EmptyState className="min-h-40 flex-1">No team scored in this round yet.</EmptyState>;
  return (
    <ItemGroup className="gap-2">
      {teams.map((team) => (
        <Item key={team.id} variant="outline" render={<Link href={`/backstage/judging/${team.id}`} />}>
          <ItemContent className="min-w-0">
            <ItemTitle className="w-full min-w-0">
              <span className="truncate">{team.teamName ?? "Untitled"}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">{trackShort(team.track)}</span>
            </ItemTitle>
          </ItemContent>
          <ItemActions>
            {team.versus ? <Badge variant={VERSUS[team.versus].variant}>{VERSUS[team.versus].label}</Badge> : null}
            <Badge variant="secondary" className="num">
              {team.score.toFixed(0)}%
            </Badge>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}
