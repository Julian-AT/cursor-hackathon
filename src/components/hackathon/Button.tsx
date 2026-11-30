import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "border-c-fg bg-c-fg text-c-on-fg hover:border-c-fg-2 hover:bg-c-fg-2",
  secondary: "border-c-border bg-c-card-3 text-c-fg hover:bg-c-card-2",
  outline: "border-c-border-strong bg-transparent text-c-fg hover:bg-c-card",
} as const;

const SIZES = {
  sm: "px-[10.5px] pt-[5.6px] pb-[5.9px] text-sm leading-[1.2]",
  md: "px-[21.6px] pt-[12.5px] pb-[12.8px] text-base leading-[1.1]",
} as const;

export interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Cursor-style pill link. External URLs open in a new tab. */
export function Button({ href, children, variant = "primary", size = "md", className }: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center gap-1.5 rounded-full border whitespace-nowrap transition-colors duration-150",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

/** Orange "Learn more →" style inline link. */
export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn("inline-flex items-center gap-1 text-c-accent hover:underline underline-offset-4", className)}
    >
      {children} <span aria-hidden="true">→</span>
    </a>
  );
}
