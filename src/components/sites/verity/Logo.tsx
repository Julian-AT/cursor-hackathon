import Link from "next/link";
import { cn } from "@/lib/utils";

const STAR = "M 16 8 L 10.161 10.161 L 8 16 L 5.839 10.161 L 0 8 L 5.839 5.839 L 8 0 L 10.161 5.839 Z";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex size-6 items-center justify-center rounded-[2px] bg-white p-1", className)}>
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path d={STAR} fill="#0d0d0f" />
      </svg>
    </span>
  );
}

/** Brand lockup; `size="lg"` is the footer variant. */
export function Logo({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  return (
    <Link href="/" aria-label="Cursor Hackathon Vienna home" className={cn("flex items-center", size === "lg" ? "gap-2" : "gap-1.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-medium text-white",
          size === "lg" ? "text-[28px] leading-[1.3] tracking-[-0.02em]" : "text-xl leading-[1.3] tracking-[-0.02em]",
        )}
      >
        Cursor Hackathon
      </span>
    </Link>
  );
}
