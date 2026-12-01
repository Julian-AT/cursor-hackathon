"use client";

import { Add01Icon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

const EASE = "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Accordion card; each item toggles independently. The plus turns into an × when open. */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const answerId = useId();

  return (
    <div className={cn("v-border relative overflow-hidden rounded-[10px] px-5 transition-colors duration-150", open ? "bg-v-card-2" : "bg-v-card hover:bg-v-card-2")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={answerId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-5 py-5 text-left"
      >
        <h3 className="flex-1 text-base leading-6 text-v-fg">{question}</h3>
        <span className={cn("flex-none text-v-muted transition-transform", EASE, open && "rotate-45")}>
          <Icon icon={Add01Icon} size={18} />
        </span>
      </button>
      <div
        id={answerId}
        role="region"
        inert={!open}
        className={cn("grid transition-[grid-template-rows,opacity]", EASE, open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <div className="overflow-hidden">
          <p className="pr-8 pb-5 text-sm leading-[1.6] text-v-muted">{answer}</p>
        </div>
      </div>
    </div>
  );
}
