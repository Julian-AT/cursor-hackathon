import Link from "next/link";
import type { ReactNode } from "react";
import { NavCrumb } from "@/components/dashboard/NavCrumb";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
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
  /** Muted, after the title: "25 of 33", "Judging open · 38/49 scores". */
  meta?: ReactNode;
  /** Right-aligned actions. */
  actions?: ReactNode;
  /** Underline tabs along the header's bottom edge. */
  tabs?: HeaderTab[];
  /** Hide the sidebar trigger and breadcrumb, for pages without a sidebar. */
  bare?: boolean;
}

/** The sticky top bar of every backstage page: sidebar toggle, where you are, and the page's actions. */
export function PageHeader({ title, meta, actions, tabs, bare = false }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-20 rounded-t-[inherit] border-b border-border bg-background/90 backdrop-blur">
      <div className="flex min-h-14 items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {bare ? null : (
            <>
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-1 h-4 data-vertical:self-center" />
            </>
          )}
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              {bare ? null : <NavCrumb />}
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate font-medium">{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {meta ? <span className="num hidden min-w-0 truncate text-sm text-muted-foreground sm:inline">{meta}</span> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {tabs ? (
        <nav aria-label="Sections" className="-mb-px flex gap-5 overflow-x-auto px-4 md:px-6">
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
              {tab.count === undefined ? null : <span className="num ml-1.5 text-muted-foreground">{tab.count}</span>}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

/** The page body below the header: one width and one spacing scale on every page. */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6", className)}>{children}</div>;
}
