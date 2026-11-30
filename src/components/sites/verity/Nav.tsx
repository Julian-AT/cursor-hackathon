"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_LINKS, SUBMIT_PATH } from "./links";
import { Logo } from "./Logo";

/** cursor.com header (dark theme): 52px bar, 1300px content, 14px links, small light pill on the right. */
const SUBMIT_PILL =
  "inline-flex items-center rounded-full border border-[#edecec] bg-[#edecec] px-[10.5px] pt-[5.6px] pb-[5.88px] text-sm leading-[14px] text-[#14120b] transition-colors duration-150 hover:border-[#d7d6d5] hover:bg-[#d7d6d5]";

export function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-v-bg px-5">
      <div aria-hidden="true" className="v-noise pointer-events-none absolute inset-0 opacity-5" />
      <div className="relative mx-auto flex h-[52px] max-w-[1300px] items-center justify-between">
        <Logo />

        <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 tab:block">
          <ul className="flex items-center">
            {NAV_LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  className="block border border-transparent px-[15px] py-[5.6px] text-sm leading-[21px] text-[#edecec] transition-colors duration-150 hover:text-[#edecec]/60"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href={SUBMIT_PATH} className={SUBMIT_PILL}>
            Submit
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
            className="-mr-2 flex size-9 flex-col items-center justify-center gap-[5px] tab:hidden"
          >
            <span className={cn("h-px w-4 bg-[#edecec] transition-transform duration-200", open && "translate-y-[3px] rotate-45")} />
            <span className={cn("h-px w-4 bg-[#edecec] transition-transform duration-200", open && "-translate-y-[3px] -rotate-45")} />
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="mx-auto max-w-[1300px] pt-1 pb-5 tab:hidden">
          <ul className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} onClick={close} className="block py-2.5 text-base leading-6 text-[#edecec]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
