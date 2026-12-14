import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { NoticeBar } from "@/components/dashboard/Notice";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { eventPhase } from "@/lib/phase";
import { clockVienna } from "@/lib/vienna-time";
import "@/components/sites/verity/verity.css";

export const metadata: Metadata = {
  title: { default: "Backstage", template: "%s · Backstage" },
  robots: { index: false, follow: false },
};

const SIDEBAR_WIDTH = { "--sidebar-width": "13rem" } as CSSProperties;

export default async function BackstageLayout({ children }: { children: ReactNode }) {
  const [viewer, state] = await Promise.all([requireStaff(), getEventState()]);
  return (
    <div className="dark relative min-h-dvh bg-background font-sans text-foreground">
      <SidebarProvider style={SIDEBAR_WIDTH}>
        <AppSidebar name={viewer.name} image={viewer.image} roles={viewer.roles} phase={eventPhase(state)} />
        <SidebarInset className="bg-background">
          {state.notice ? <NoticeBar text={state.notice.text} time={clockVienna(new Date(state.notice.at))} /> : null}
          {children}
        </SidebarInset>
      </SidebarProvider>
      <div aria-hidden="true" className="v-noise pointer-events-none fixed inset-0 z-10 opacity-5" />
    </div>
  );
}
