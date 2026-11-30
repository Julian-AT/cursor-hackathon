import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1300px] px-5 tab:px-8", className)}>{children}</div>;
}

export function Section({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-16 py-12 tab:py-16", className)}>
      <Container>{children}</Container>
    </section>
  );
}

/** Cursor's heading pattern: a statement followed by a muted continuation. */
export function Lead({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <h2 className={cn("max-w-[30ch] text-[22px] leading-[1.3] tracking-[-0.005em] tab:text-[26px] tab:leading-[1.25]", className)}>
      {title}
      {children ? (
        <>
          {" "}
          <span className="text-c-sec">{children}</span>
        </>
      ) : null}
    </h2>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[10px] bg-c-card", className)}>{children}</div>;
}
