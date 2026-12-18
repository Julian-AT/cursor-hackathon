"use client";

import {
  ChartColumnIcon,
  ChartNoAxesColumnIcon,
  HistoryIcon,
  LifeBuoyIcon,
  Settings2Icon,
  UsersRoundIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  FolderKanbanIcon,
  GavelIcon,
  KeyRoundIcon,
  LayoutGridIcon,
  LogOutIcon,
  type LucideIcon,
  MicIcon,
  PresentationIcon,
  RocketIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { setViewAs } from "@/app/backstage/(app)/actions";
import { CommandPaletteTrigger } from "@/components/dashboard/command/CommandPalette";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { activeItem, type NavGroup, type NavIcon, type NavItem, navFor } from "@/lib/backstage-nav";
import type { EventPhase } from "@/lib/phase";
import { homeFor, ROLE_LABELS, type Role, STAFF_ROLES, type StaffRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIcon, LucideIcon> = {
  now: LayoutGridIcon,
  insights: ChartColumnIcon,
  score: GavelIcon,
  stats: ChartNoAxesColumnIcon,
  control: SlidersHorizontalIcon,
  kickoff: RocketIcon,
  mc: MicIcon,
  pitch: PresentationIcon,
  reveal: SparklesIcon,
  teams: FolderKanbanIcon,
  staff: UsersIcon,
  access: KeyRoundIcon,
  participants: UsersRoundIcon,
  help: LifeBuoyIcon,
  activity: HistoryIcon,
  settings: Settings2Icon,
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase();
}

interface AppSidebarProps {
  name: string;
  email: string;
  image: string | null;
  /** The roles this view shows: the account's own, or the one it previews. */
  roles: Role[];
  phase: EventPhase;
  /** Roles the account may preview Backstage as; empty hides "View as". */
  previewable: StaffRole[];
  viewingAs: StaffRole | null;
}

export function AppSidebar({ name, email, image, roles, phase, previewable, viewingAs }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();
  const groups = navFor(roles);
  const shared = groups.filter((group) => !group.admin);
  const adminOnly = groups.filter((group) => group.admin);
  const active = activeItem(pathname, groups)?.item.href;
  const [switching, startSwitch] = useTransition();
  const viewAs = (value: string) =>
    startSwitch(async () => {
      const result = await setViewAs(value === "self" ? null : value);
      if (!result.ok) return;
      const previewed = previewable.find((role) => role === value);
      router.push(previewed ? homeFor([previewed]) : "/backstage");
      router.refresh();
    });
  const roleLine = STAFF_ROLES.filter((role) => roles.includes(role))
    .map((role) => ROLE_LABELS[role])
    .join(" · ");

  const signOut = () =>
    startSignOut(async () => {
      await authClient.signOut();
      router.push("/backstage/sign-in");
      router.refresh();
    });

  const phaseLine = (
    <>
      <span className="truncate">{phase.label}</span>
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", phase.open ? "bg-emerald-400" : "bg-muted-foreground")} />
    </>
  );

  return (
    <Sidebar variant="inset" className="dark">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href={roles.includes("admin") ? "/backstage/admin/judging" : homeFor(roles)} />}>
              <span className="flex size-8 shrink-0 items-center justify-center">
                <GrokBuildMark className="h-7! w-auto! text-sidebar-foreground" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm leading-5 font-medium">Backstage</span>
                <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">{phaseLine}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <CommandPaletteTrigger />
      </SidebarHeader>
      <SidebarContent>
        {shared.map((group) => (
          <NavSection key={group.label} group={group} active={active} />
        ))}
        {adminOnly.map((group) => (
          <NavSection key={group.label} group={group} active={active} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent" />}>
                <Avatar>
                  {image ? <AvatarImage src={image} alt="" /> : null}
                  <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-medium">{name}</span>
                  <span className="truncate text-xs text-muted-foreground">{roleLine}</span>
                </span>
                <ChevronsUpDownIcon className="ml-auto size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" sideOffset={6} className="dark">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
                    <span className="truncate text-sm text-foreground">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">{email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {previewable.length > 0 ? (
                  <>
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-xs text-muted-foreground">View Backstage as</DropdownMenuLabel>
                      <DropdownMenuRadioGroup value={viewingAs ?? "self"} onValueChange={(value) => viewAs(String(value))}>
                        <DropdownMenuRadioItem value="self" disabled={switching}>
                          Yourself
                        </DropdownMenuRadioItem>
                        {previewable.map((role) => (
                          <DropdownMenuRadioItem key={role} value={role} disabled={switching}>
                            {ROLE_LABELS[role]}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                <DropdownMenuItem onClick={signOut} disabled={signingOut}>
                  <LogOutIcon />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function NavLink({ item, active }: { item: NavItem; active: string | undefined }) {
  const Icon = ICONS[item.icon];
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active === item.href}
        tooltip={item.label}
        render={item.external ? <Link href={item.href} target="_blank" rel="noopener" /> : <Link href={item.href} />}
      >
        <Icon />
        <span>{item.label}</span>
        {item.external ? <ExternalLinkIcon className="ml-auto size-3.5 text-muted-foreground" /> : null}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavSection({ group, active }: { group: NavGroup; active: string | undefined }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
      <SidebarMenu>
        {group.items.map((item) => (
          <NavLink key={item.href} item={item} active={active} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
