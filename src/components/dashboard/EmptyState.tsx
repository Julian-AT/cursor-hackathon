import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Where a chart or list will be: a dashed box with one centred line, sized by the caller. */
export function EmptyState({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-lg border border-dashed border-border px-4 text-center text-sm text-muted-foreground", className)}>{children}</div>
  );
}
