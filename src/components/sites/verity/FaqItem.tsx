"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const SPRING = "duration-500 ease-[cubic-bezier(0.34,1.2,0.64,1)]";

/** Accordion card; each item toggles independently (source "Question" component, Open/Closed variants). */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const answerId = useId();

  return (
    <div
      data-framer-name={open ? "Open" : "Closed"}
      className="v-border w-full overflow-hidden rounded-2xl bg-v-card px-6"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={answerId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between py-6 text-left"
      >
        <h3 className="flex-1 text-lg leading-[1.4] text-white">{question}</h3>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={cn("ml-5 size-5 flex-none transition-transform", SPRING, open ? "rotate-0" : "rotate-90")}
          fill="none"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d={open ? "M 5 12 L 19 12" : "M 12 4 L 12 20 M 4 12 L 20 12"} />
        </svg>
      </button>
      <div
        id={answerId}
        role="region"
        inert={!open}
        className={cn("grid transition-[grid-template-rows,opacity]", SPRING, open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <div className="overflow-hidden">
          <p className="pr-6 pb-6 text-base leading-[1.45] text-v-muted">{answer}</p>
        </div>
      </div>
    </div>
  );
}
