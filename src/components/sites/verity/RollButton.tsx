import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  white: "bg-white text-v-ink hover:bg-white/70",
  outline: "v-border text-white [--v-border-color:rgba(255,255,255,0.16)] hover:bg-white/6",
} as const;

export interface RollButtonProps {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  className?: string;
}

/** Pill-ish CTA whose label rolls up to a duplicate copy on hover (source "Primary" / "Outline White"). */
export function RollButton({ href, children, variant = "white", className }: RollButtonProps) {
  const classes = cn(
    "group inline-flex h-11 items-center justify-center rounded-xl px-4 pt-px text-[15px] font-medium transition-colors duration-300",
    VARIANTS[variant],
    className,
  );
  const label = (
    <span className="v-roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={classes}>
        {label}
      </Link>
    );
  }
  return (
    <a href={href} className={classes}>
      {label}
    </a>
  );
}
