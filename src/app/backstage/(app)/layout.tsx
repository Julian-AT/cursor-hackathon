import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { BackstageCommandPalette } from "@/components/dashboard/command/BackstageCommandPalette";
import { NoticeBar } from "@/components/dashboard/Notice";
import { ViewAsBanner } from "@/components/dashboard/ViewAsBanner";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { eventPhase } from "@/lib/phase";
import { previewableRoles, ROLE_LABELS } from "@/lib/roles";
import { clockVienna } from "@/lib/vienna-time";
import "@/components/sites/verity/verity.css";

export const metadata: Metadata = {
  title: { default: "Backstage", template: "%s · Backstage" },
  robots: { index: false, follow: false },
};

const SIDEBAR_WIDTH = { "--sidebar-width": "15rem" } as CSSProperties;

export default async function BackstageLayout({ children }: { children: ReactNode }) {
  const [viewer, state] = await Promise.all([requireStaff(), getEventState()]);
  return (
    <div className="backstage-shell dark relative min-h-dvh bg-sidebar font-sans text-foreground [&_[data-slot=progress-track]]:bg-foreground/10">
      <SidebarProvider style={SIDEBAR_WIDTH}>
        <AppSidebar
          name={viewer.name}
          email={viewer.email}
          image={viewer.image}
          roles={viewer.roles}
          phase={eventPhase(state)}
          previewable={previewableRoles(viewer.actualRoles)}
          viewingAs={viewer.viewingAs}
        />
        <SidebarInset className="min-w-0 bg-background md:ring-1 md:ring-border">
          {viewer.viewingAs ? <ViewAsBanner role={ROLE_LABELS[viewer.viewingAs]} /> : null}
          {state.notice ? <NoticeBar text={state.notice.text} time={clockVienna(new Date(state.notice.at))} /> : null}
          {children}
        </SidebarInset>
        <BackstageCommandPalette />
      </SidebarProvider>
      <div aria-hidden="true" className="v-noise pointer-events-none fixed inset-0 z-10 opacity-5" />
    </div>
  );
}
