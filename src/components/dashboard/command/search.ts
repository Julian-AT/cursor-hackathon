import { ROLE_LABELS, type Role } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";

/** A page the viewer may open, as the server wrapper passes it in. */
export interface PalettePage {
  href: string;
  label: string;
  group: string;
}

export type PaletteGroup = "Pages" | "Teams" | "Staff";

export interface PaletteEntry {
  id: string;
  group: PaletteGroup;
  label: string;
  /** One muted line: track and repo, a page's section, a person's roles. */
  hint: string;
  /** Searched as well as the label: repo, login, track, table, email. */
  keywords: string[];
  href: string;
}

/** What the search action returns for the viewer: teams they may see (a judge's own only) and, for admins, staff. */
export interface SearchIndex {
  teams: PaletteEntry[];
  staff: PaletteEntry[];
}

export const PALETTE_GROUPS: readonly PaletteGroup[] = ["Pages", "Teams", "Staff"];
const PER_GROUP = 8;

export function pageEntries(pages: readonly PalettePage[]): PaletteEntry[] {
  return pages.map((page) => ({ id: `page:${page.href}`, group: "Pages", label: page.label, hint: page.group, keywords: [page.group], href: page.href }));
}

export interface DirectoryTeam {
  id: string;
  name: string | null;
  repoFullName: string;
  track: string | null;
  submitterLogin: string;
  tableLabel: string | null;
}

/** Every team for staff with `team: read`; `canOpen` (submission: read) links the detail page, else the filtered list. */
export function teamEntries(teams: readonly DirectoryTeam[], canOpen: boolean): PaletteEntry[] {
  return teams.map((team) => ({
    id: `team:${team.id}`,
    group: "Teams",
    label: team.name ?? team.repoFullName,
    hint: [team.tableLabel ? `Table ${team.tableLabel}` : null, team.track ? trackShort(team.track) : null, team.repoFullName].filter(Boolean).join(" · "),
    keywords: [team.repoFullName, team.submitterLogin, team.track ?? "", team.tableLabel ? `table ${team.tableLabel}` : ""].filter(Boolean),
    href: canOpen ? `/backstage/admin/submissions/${team.id}` : `/backstage/admin/submissions?q=${encodeURIComponent(team.repoFullName)}`,
  }));
}

export interface QueuedTeam {
  id: string;
  round: "track" | "final";
  teamName: string | null;
  track: string | null;
}

/** A judge's own assignments, each to its scoring page; a team in both rounds shows twice, marked by round. */
export function judgeEntries(queue: readonly QueuedTeam[]): PaletteEntry[] {
  return queue.map((item) => ({
    id: `evaluation:${item.id}`,
    group: "Teams",
    label: item.teamName ?? "Untitled team",
    hint: [item.round === "final" ? "Final" : null, item.track ? trackShort(item.track) : null].filter(Boolean).join(" · "),
    keywords: [item.track ?? "", item.round === "final" ? "final" : ""].filter(Boolean),
    href: `/backstage/judging/${item.id}`,
  }));
}

export interface StaffPerson {
  id: string;
  name: string;
  email: string;
  roles: readonly Role[];
}

export function staffEntries(people: readonly StaffPerson[]): PaletteEntry[] {
  return people.map((person) => ({
    id: `person:${person.id}`,
    group: "Staff",
    label: person.name,
    hint: [person.roles.map((role) => ROLE_LABELS[role]).join(", "), person.email].filter(Boolean).join(" · "),
    keywords: [person.email],
    href: `/backstage/staff/access?q=${encodeURIComponent(person.email)}`,
  }));
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function tokenScore(token: string, label: string, keywords: readonly string[]): number {
  if (label === token) return 100;
  if (label.startsWith(token)) return 80;
  if (label.split(/[\s\-_/.]+/).some((word) => word.startsWith(token))) return 60;
  if (label.includes(token)) return 40;
  if (keywords.some((keyword) => keyword.startsWith(token) || keyword.split(/[\s\-_/.]+/).some((word) => word.startsWith(token)))) return 30;
  if (keywords.some((keyword) => keyword.includes(token))) return 20;
  return 0;
}

/** How well an entry matches: every word of the query must hit the label or a keyword; 0 means no match. */
export function matchScore(query: string, entry: PaletteEntry): number {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;
  const label = normalize(entry.label);
  const keywords = entry.keywords.map(normalize);
  let total = 0;
  for (const token of tokens) {
    const score = tokenScore(token, label, keywords);
    if (score === 0) return 0;
    total += score;
  }
  return total;
}

/**
 * The palette's results in group order (pages, teams, staff), best match first within a group and at most `perGroup`
 * each. An empty query lists only the pages, in their sidebar order.
 */
export function searchPalette(query: string, entries: readonly PaletteEntry[], perGroup: number = PER_GROUP): PaletteEntry[] {
  if (query.trim() === "") return entries.filter((entry) => entry.group === "Pages");
  return PALETTE_GROUPS.flatMap((group) =>
    entries
      .filter((entry) => entry.group === group)
      .map((entry) => ({ entry, score: matchScore(query, entry) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label))
      .slice(0, perGroup)
      .map(({ entry }) => entry),
  );
}
