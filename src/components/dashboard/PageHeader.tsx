import Link from "next/link";
import type { ReactNode } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export interface HeaderTab {
  href: string;
  label: string;
  active: boolean;
  /** A count after the label. */
  count?: number;
}

interface PageHeaderProps {
  title: ReactNode;
  /** Muted, inline after the title: "25 of 33", "Judging open · 38/49 scores". */
  meta?: ReactNode;
  /** Right-aligned actions. */
  actions?: ReactNode;
  /** Underline tabs along the header's bottom edge. */
  tabs?: HeaderTab[];
  /** Hide the sidebar trigger, for pages without a sidebar. */
  bare?: boolean;
}

/** The sticky top bar of every backstage page. */
export function PageHeader({ title, meta, actions, tabs, bare = false }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-v-line bg-background/90 backdrop-blur">
      <div className="flex min-h-14 items-center justify-between gap-4 px-4 tab:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {bare ? null : <SidebarTrigger className="-ml-1 md:hidden" />}
          <h1 className="max-w-[70%] shrink-0 truncate text-lg leading-7 text-foreground tab:text-xl">{title}</h1>
          {meta ? <span className="min-w-0 truncate text-sm text-muted-foreground tabular-nums">{meta}</span> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {tabs ? (
        <nav aria-label="Sections" className="-mb-px flex gap-5 overflow-x-auto px-4 tab:px-6">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "border-b-2 pb-2 text-sm whitespace-nowrap transition-colors duration-150",
                tab.active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {tab.count === undefined ? null : <span className="ml-1.5 text-muted-foreground tabular-nums">{tab.count}</span>}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

/** The page body below the header. */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-8 px-4 py-6 tab:px-6", className)}>{children}</div>;
}
