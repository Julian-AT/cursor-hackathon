"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { LUMA_URL, NAV_LINKS } from "./event";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 text-[15px] tracking-[-0.01em] text-c-fg", className)}>
      <span aria-hidden="true" className="font-mono text-c-accent">
        {">_"}
      </span>
      <span>
        Cursor Hackathon <span className="text-c-sec">Vienna</span>
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-c-border bg-c-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-[52px] max-w-[1300px] items-center justify-between gap-6 px-5 tab:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center tab:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="px-[15px] py-[5.6px] text-sm text-c-fg transition-colors hover:text-c-sec">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button href={LUMA_URL} variant="outline" size="sm" className="hidden tab:inline-flex">
            Register
          </Button>
          <Button href="/submit" size="sm">
            Submit
          </Button>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="-mr-2 flex size-9 flex-col items-center justify-center gap-[5px] tab:hidden"
          >
            <span className={cn("h-px w-4 bg-c-fg transition-transform", open && "translate-y-[3px] rotate-45")} />
            <span className={cn("h-px w-4 bg-c-fg transition-transform", open && "-translate-y-[3px] -rotate-45")} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-c-border px-5 pt-2 pb-5 tab:hidden">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-2.5 text-base text-c-fg">
              {l.label}
            </a>
          ))}
          <Button href={LUMA_URL} variant="outline" size="sm" className="mt-3">
            Register on Luma
          </Button>
        </nav>
      )}
    </header>
  );
}
