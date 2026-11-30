"use client";

import Image from "next/image";
import { useCallback, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { DispersionBands } from "./DispersionBands";
import { ACCENT } from "./theme";

export interface UseCase {
  title: string;
  description: string;
  /** Stroke path (24×24 viewBox) of the accent line icon. */
  icon: { d: string; transform: string };
  image: string;
  alt: string;
  seed: number;
}

export const USE_CASES: readonly UseCase[] = [
  {
    title: "Recurring tasks",
    description:
      "The reports, updates, and check-ins your team does on repeat now happen automatically — on schedule, every time, without anyone lifting a finger.",
    icon: {
      d: "M 4 12.001 L 0 16.001 M 0 16.001 L 4 20.001 M 0 16.001 L 13 16.001 C 14.657 16.001 16 14.657 16 13.001 L 16 10 M 12 8 L 16 4 M 16 4 L 12 0 M 16 4 L 3 4 C 1.343 4 0 5.343 0 7 L 0 10",
      transform: "translate(4 2)",
    },
    image: "/sites/verity/images/gGHkSTfi9EE0JCyl1GqMWyhWjjw.png",
    alt: "Verity scheduled tasks dashboard showing recurring automations with triggers, agents, run counts, and status.",
    seed: 748,
  },
  {
    title: "Lead routing",
    description:
      "New leads get enriched, scored, and sent to the right rep the moment they arrive — so nothing sits waiting and no opportunity ever slips through the cracks.",
    icon: { d: "M 19 7.207 L 0 0 L 7.207 19 L 10.483 10.483 Z", transform: "translate(3 3)" },
    image: "/sites/verity/images/ZdbKfiKUHNsEj58WfrEd4v7O4M.png",
    alt: "Verity lead routing agent dashboard with metrics for leads routed, response time, success rate, and recent runs.",
    seed: 483,
  },
  {
    title: "Ticket triage",
    description:
      "Incoming tickets get sorted, prioritized, and routed before anyone touches them — so your team starts every day with a clean, organized queue.",
    icon: {
      d: "M 16 0 L 2 0 C 0.895 0 0 0.895 0 2 L 0 12 C 0 13.105 0.895 14 2 14 L 5 14 L 8.646 17.646 C 8.842 17.842 9.158 17.842 9.354 17.646 L 13 14 L 16 14 C 17.105 14 18 13.105 18 12 L 18 2 C 18 0.895 17.105 0 16 0 Z",
      transform: "translate(3 3)",
    },
    image: "/sites/verity/images/dMMIpvTBZYg5OTSRDFF6Jjyttw.png",
    alt: "Verity ticket triage view showing an AI agent classifying and routing a support ticket through five steps.",
    seed: 270,
  },
  {
    title: "Live reporting",
    description:
      "Daily and weekly reports build and deliver themselves straight to your inbox — no spreadsheets to update, no numbers to copy, no Monday scramble.",
    icon: { d: "M 0 0 L 0 18 L 18 18 M 4 13 L 9.25 7.75 L 12.75 11.25 L 18 6", transform: "translate(3 3)" },
    image: "/sites/verity/images/Q6yMkkxQ2S0fq4gCsU0ROwVsHo.png",
    alt: "Verity insights dashboard with automation metrics, a tasks-per-day bar chart, and top-performing agents.",
    seed: 483,
  },
];

const SHADER_COLORS = ["#0d0d0f", ACCENT, "#0d0d0f"] as const;

/** Client-only media match; false during SSR so WebGL canvases only mount for the layout actually shown. */
export function useMediaMatch(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function UseCaseHeader({ item, chevron }: { item: UseCase; chevron: boolean }) {
  return (
    <div className="flex w-full items-center gap-4">
      <div className="v-border flex shrink-0 items-center justify-center rounded-lg bg-v-card-2 p-2.5">
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path
            d={item.icon.d}
            transform={item.icon.transform}
            fill="none"
            stroke={ACCENT}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h3 className="min-w-0 flex-1 text-left text-xl leading-[1.3] tracking-[-0.02em] text-white">{item.title}</h3>
      {chevron && (
        <svg viewBox="0 0 24 24" className="relative z-[1] size-4 shrink-0" aria-hidden="true">
          <path
            d="M 0 12 L 6 6 L 0 0"
            transform="translate(9 6)"
            fill="none"
            stroke="#fff"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}

export function UseCaseDescription({ item }: { item: UseCase }) {
  return (
    <div className="flex w-full items-start gap-4">
      <div className="size-10 shrink-0" />
      <p className="max-w-[80%] min-w-0 flex-1 text-left text-base leading-[1.45] text-v-muted">{item.description}</p>
    </div>
  );
}

export interface UseCaseDashboardProps {
  item: UseCase;
  /** Mount the WebGL shader; off for hidden panels to stay well under the browser's context limit. */
  shader: boolean;
  imageClassName: string;
  sizes: string;
}

/** Screenshot centred over a vertically masked DispersionBands panel (source "Use Case Image" + "Large N"). */
export function UseCaseDashboard({ item, shader, imageClassName, sizes }: UseCaseDashboardProps) {
  return (
    <div className="relative flex size-full items-center justify-center overflow-hidden bg-v-card p-10">
      <div className="absolute inset-0 z-0 [mask-image:linear-gradient(0deg,transparent_0%,#000_50%,transparent_100%)]">
        {shader && (
          <div className="absolute inset-px">
            <DispersionBands colors={SHADER_COLORS} seed={item.seed} speed={0.1} lensScale={4.5} />
          </div>
        )}
      </div>
      <div className={cn("v-border relative shrink-0 rounded-[4px]", imageClassName)}>
        <Image
          src={item.image}
          alt={item.alt}
          width={1531}
          height={1089}
          sizes={sizes}
          className="block h-auto w-full rounded-[4px] select-none"
          draggable={false}
        />
      </div>
    </div>
  );
}
