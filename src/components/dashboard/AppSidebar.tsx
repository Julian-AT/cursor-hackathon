"use client";

import { FolderKanbanIcon, GavelIcon, LayoutGridIcon, LogOutIcon, type LucideIcon, TrophyIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import type { EventPhase } from "@/lib/phase";
import { homeFor, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  show: (roles: readonly Role[]) => boolean;
}

const has = (role: Role) => (roles: readonly Role[]) => roles.includes(role);

const NAV: readonly NavItem[] = [
  { href: "/backstage", label: "Now", icon: LayoutGridIcon, show: (roles) => homeFor(roles) === "/backstage" },
  { href: "/backstage/judging", label: "Scoring", icon: GavelIcon, show: has("judge") },
  { href: "/backstage/admin/submissions", label: "Teams", icon: FolderKanbanIcon, show: (roles) => ["admin", "mentor", "crew"].some((role) => roles.includes(role as Role)) },
  { href: "/backstage/admin/judging", label: "Judging", icon: TrophyIcon, show: has("admin") },
  { href: "/backstage/admin/people", label: "People", icon: UsersIcon, show: has("admin") },
];

/** The nav entry for a page is the longest href that prefixes its path, so detail pages light up their list. */
function activeHref(pathname: string, hrefs: string[]): string | undefined {
  return hrefs.filter((href) => pathname === href || pathname.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase();
}

interface AppSidebarProps {
  name: string;
  image: string | null;
  roles: Role[];
  phase: EventPhase;
}

export function AppSidebar({ name, image, roles, phase }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();
  const items = NAV.filter((item) => item.show(roles));
  const active = activeHref(
    pathname,
    items.map((item) => item.href),
  );

  const signOut = () =>
    startSignOut(async () => {
      await authClient.signOut();
      router.push("/backstage/sign-in");
      router.refresh();
    });

  const phaseLine = (
    <>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", phase.open ? "bg-foreground" : "bg-muted-foreground")} />
      {phase.label}
    </>
  );

  return (
    <Sidebar className="dark border-sidebar-border">
      <SidebarHeader className="gap-0.5 px-4 pt-4 pb-3">
        <span className="text-sm font-medium text-sidebar-foreground">Backstage</span>
        {roles.includes("admin") ? (
          <Link href="/backstage/admin/judging" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-sidebar-foreground">
            {phaseLine}
          </Link>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">{phaseLine}</span>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {items.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton isActive={active === item.href} render={<Link href={item.href} />}>
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2">
          <Avatar className="size-7">
            {image ? <AvatarImage src={image} alt="" /> : null}
            <AvatarFallback className="text-[11px]">{initials(name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-sm text-sidebar-foreground">{name}</span>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground disabled:opacity-50"
          >
            <LogOutIcon className="size-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
