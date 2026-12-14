import type { ReactNode } from "react";

/** One muted line where a list would be, plus the next step as a link if there is one. */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>;
}
