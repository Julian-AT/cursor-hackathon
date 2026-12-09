import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** cursor.com dark-theme pills: light primary / dark grey secondary, fully rounded. */
const VARIANTS = {
  primary: "border-[#ededed] bg-[#ededed] text-v-ink hover:border-[#d4d4d4] hover:bg-[#d4d4d4]",
  secondary: "border-v-line bg-v-card-3 text-v-fg hover:bg-[#2a2a2e]",
} as const;

const SIZES = {
  /** 43px, cursor.com hero buttons. */
  md: "px-[21.6px] pt-[12.48px] pb-[12.8px] text-base leading-4 tracking-[0.08px]",
  /** 27px, cursor.com header buttons. */
  sm: "px-[10.5px] pt-[5.6px] pb-[5.88px] text-sm leading-[14px]",
} as const;

export interface CursorButtonProps {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  className?: string;
}

/** The pill classes, for elements that aren't links (e.g. form buttons). */
export function cursorButtonClasses(variant: keyof typeof VARIANTS = "primary", size: keyof typeof SIZES = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-full border whitespace-nowrap transition-colors duration-150",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function CursorButton({ href, children, variant = "primary", size = "md", className }: CursorButtonProps) {
  const classes = cursorButtonClasses(variant, size, className);
  if (href.startsWith("/") || href.startsWith("#")) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {children}
    </a>
  );
}
