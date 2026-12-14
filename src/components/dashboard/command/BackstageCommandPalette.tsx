import { CommandPalette } from "@/components/dashboard/command/CommandPalette";
import { requireStaff } from "@/lib/access";
import { navFor } from "@/lib/backstage-nav";

/** Mount once in the backstage layout: the palette with the pages this viewer's roles may open. */
export async function BackstageCommandPalette() {
  const viewer = await requireStaff();
  const pages = navFor(viewer.roles).flatMap((group) => group.items.map((item) => ({ href: item.href, label: item.label, group: group.admin ? "Admin" : group.label })));
  // A role preview swaps the roles; the key drops the previous view's loaded teams with it.
  return <CommandPalette key={`${viewer.id}:${viewer.roles.join(",")}`} pages={pages} />;
}
