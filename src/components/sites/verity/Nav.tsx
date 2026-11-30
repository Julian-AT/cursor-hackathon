"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CONTACT_URL, NAV_LINKS, SIGN_IN_URL } from "./links";
import { Logo } from "./Logo";
import { Reveal } from "./Reveal";
import { RollButton } from "./RollButton";

function NavLink({ href, label, onClick }: { href: string; label: string; onClick?: () => void }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="rounded-[10px] p-1 text-[15px] leading-[1.45] text-white transition-colors duration-300 hover:text-v-muted"
    >
      {label}
    </a>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  const bar = "absolute left-2.5 h-0.5 w-5 rounded-[1px] bg-white transition-all duration-300";
  return (
    <span className="relative block size-10">
      <span className={cn(bar, open ? "top-[19px] rotate-45" : "top-3")} />
      <span className={cn(bar, "top-[19px]", open && "opacity-0")} />
      <span className={cn(bar, open ? "top-[19px] -rotate-45" : "top-[26px]")} />
    </span>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Reveal as="header" onMount y={-12} delay={0.2} className="fixed inset-x-0 top-0 z-50">
      <nav
        className={cn(
          "flex flex-col px-6 py-4 backdrop-blur-[10px] transition-[background-color,border-radius,padding] duration-300 tab:flex-row tab:items-center tab:justify-center desk:px-10",
          open ? "rounded-b-3xl bg-[rgba(5,5,5,0.5)] pb-8" : "bg-[rgba(13,13,15,0.1)]",
        )}
      >
        <div className="flex w-full flex-col tab:max-w-[1120px] tab:flex-row tab:items-center tab:justify-between">
          <div className="flex h-10 items-center justify-between tab:h-auto tab:min-w-[300px]">
            <Logo />
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="-mr-1 tab:hidden"
            >
              <MenuIcon open={open} />
            </button>
          </div>

          <div
            className={cn(
              "flex-col gap-3 pt-4 tab:flex tab:flex-1 tab:flex-row tab:items-center tab:justify-center tab:pt-0",
              open ? "flex" : "hidden",
            )}
          >
            <div className="flex flex-col items-start gap-1.5 tab:flex-row tab:items-center tab:gap-2.5 desk:gap-4">
              {NAV_LINKS.map((l) => (
                <NavLink key={l.label} {...l} onClick={close} />
              ))}
            </div>
          </div>

          <div
            className={cn(
              "flex-col items-start gap-4 pt-4 tab:flex tab:min-w-[300px] tab:flex-row tab:items-center tab:justify-end tab:pt-0",
              open ? "flex" : "hidden",
            )}
          >
            <div className="pt-4 tab:pt-0">
              <NavLink href={SIGN_IN_URL} label="Sign In" />
            </div>
            <RollButton href={CONTACT_URL} variant="outline" className="hidden tab:inline-flex">
              Try Verity Free
            </RollButton>
            <RollButton href={CONTACT_URL} variant="white" className="tab:hidden">
              Try Verity Free
            </RollButton>
          </div>
        </div>
      </nav>
    </Reveal>
  );
}
