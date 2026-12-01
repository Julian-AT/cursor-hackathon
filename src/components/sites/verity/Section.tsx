import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page section aligned with the header: 1300px content, 20px gutters. */
export function Section({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-16 px-5 py-20 tab:py-28", className)}>
      <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-10 tab:gap-14">{children}</div>
    </section>
  );
}

/** cursor.com-style card: dark grey surface, 10px radius, hairline border. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("v-border relative rounded-[10px] bg-v-card", className)}>{children}</div>;
}
