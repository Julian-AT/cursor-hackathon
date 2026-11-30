"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CONTACT_URL } from "./links";
import { RollButton } from "./RollButton";
import { ACCENT } from "./theme";

interface Plan {
  name: string;
  monthly: number;
  yearly: number;
  description: string;
  benefits: readonly string[];
  popular?: boolean;
}

const PLANS: readonly Plan[] = [
  {
    name: "Starter",
    monthly: 0,
    yearly: 0,
    description: "For individuals exploring what automation can do.",
    benefits: ["3 active agents", "500 runs per month", "Core integrations", "Run history", "Email support"],
  },
  {
    name: "Pro",
    monthly: 19,
    yearly: 15,
    description: "For teams who need more output without more headcount.",
    benefits: ["Unlimited agents", "Unlimited runs", "100+ integrations", "Advanced logic & branching", "Priority support"],
    popular: true,
  },
  {
    name: "Teams",
    monthly: 29,
    yearly: 25,
    description: "For growing teams who need a scalable workflow at speed.",
    benefits: ["Everything in Pro", "Up to 15 members", "Shared workspaces", "Role-based access", "Dedicated support"],
  },
];

const easeOutQuint = (t: number) => 1 - (1 - t) ** 5;

function tween(from: number, to: number, seconds: number, onFrame: (n: number) => void): () => void {
  const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();
  let frame = 0;
  const step = (now: number) => {
    const t = instant ? 1 : Math.min(1, (now - start) / (seconds * 1000));
    onFrame(Math.round(from + (to - from) * easeOutQuint(t)));
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/** Price that counts up from 0 each time it scrolls into view and tweens between values (Framer "Counter"). */
function AnimatedPrice({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  const targetRef = useRef(value);
  const cancelRef = useRef<() => void>(() => undefined);
  const runRef = useRef<(from: number, seconds: number) => void>(() => undefined);

  useEffect(() => {
    const run = (from: number, seconds: number) => {
      cancelRef.current();
      cancelRef.current = tween(from, targetRef.current, seconds, (n) => {
        shownRef.current = n;
        setShown(n);
      });
    };
    runRef.current = run;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) run(0, 1);
      },
      { threshold: 1 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelRef.current();
    };
  }, []);

  useEffect(() => {
    if (targetRef.current === value) return;
    targetRef.current = value;
    runRef.current(shownRef.current, 1.2);
  }, [value]);

  return (
    <span ref={ref} className="relative block">
      <span aria-hidden="true" className="invisible">
        ${value}
      </span>
      <span className="absolute inset-0">${shown}</span>
    </span>
  );
}

function Check({ accent }: { accent: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 flex-none" aria-hidden="true">
      <path
        d="M 0 6 L 6 12 L 18 0"
        transform="translate(3 6)"
        fill="none"
        stroke={accent ? ACCENT : "#b0b0b0"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlanCard({ plan, yearly }: { plan: Plan; yearly: boolean }) {
  return (
    <div
      data-framer-name={`${plan.popular ? "Popular" : "Default"} - ${yearly ? "Yearly" : "Monthly"}`}
      className={cn(
        "v-border flex flex-col gap-6 rounded-2xl p-6 tab:p-8",
        plan.popular ? "bg-v-card-2" : "bg-v-card",
      )}
    >
      <div className="flex flex-col gap-6 border-b border-white/6 pb-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[23px] leading-[1.3] tracking-[-0.02em] text-white desk:text-[28px]">{plan.name}</h3>
            {plan.popular && (
              <span className="v-border rounded-md bg-v-card-2 px-2.5 pt-[5px] pb-1 text-xs leading-3 font-medium tracking-[0.06em] text-v-accent uppercase [--v-border-color:#21d2ed]">
                Popular
              </span>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-end gap-1.5">
              <p className="text-[48px] leading-[1.05] tracking-[-0.04em] text-white">
                <AnimatedPrice value={yearly ? plan.yearly : plan.monthly} />
              </p>
              <p className="pb-1.5 text-sm leading-[1.5] text-v-muted">user/mo</p>
            </div>
            <p className="max-w-[90%] text-base leading-[1.45] text-v-muted">{plan.description}</p>
          </div>
        </div>
        <RollButton href={CONTACT_URL} variant={plan.popular ? "white" : "outline"} className="w-full">
          Get started
        </RollButton>
      </div>
      <ul className="flex flex-col gap-2.5">
        {plan.benefits.map((benefit) => (
          <li key={benefit} className="flex items-center gap-2">
            <Check accent={!!plan.popular} />
            <span className={cn("text-base leading-[1.45]", plan.popular ? "text-white" : "text-v-muted")}>
              {benefit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SWITCH_EASE = "duration-500 ease-[cubic-bezier(0.34,1.36,0.64,1)]";

/** Monthly/Yearly switch plus the three plan cards. */
export function PricingPlans() {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="flex flex-col items-center gap-6">
      <button
        type="button"
        role="switch"
        aria-checked={yearly}
        aria-label="Bill yearly"
        data-framer-name="Pricing/Switch subscription"
        onClick={() => setYearly((v) => !v)}
        className="group flex cursor-pointer items-center gap-2"
      >
        <span className={cn("text-base leading-[1.45] transition-colors", SWITCH_EASE, yearly ? "text-v-muted" : "text-white")}>
          Monthly
        </span>
        <span className="relative h-7 w-12 rounded-lg bg-white/6">
          <span
            className={cn(
              "absolute top-1 h-5 w-5 rounded-[5px] transition-[left,width,background-color] group-active:w-6",
              SWITCH_EASE,
              yearly ? "left-6 bg-white group-active:left-5" : "left-1 bg-v-muted",
            )}
          />
        </span>
        <span className="flex items-center gap-2.5">
          <span className={cn("text-base leading-[1.45] transition-colors", SWITCH_EASE, yearly ? "text-white" : "text-v-muted")}>
            Yearly
          </span>
          <span
            className={cn(
              "v-border rounded-md px-2.5 pt-[5px] pb-1 text-xs leading-3 font-medium tracking-[0.06em] uppercase transition-colors after:transition-colors",
              SWITCH_EASE,
              yearly
                ? "bg-white text-[#09090b] desk:bg-v-card-2 desk:text-white desk:[--v-border-color:rgba(255,255,255,0.12)]"
                : "bg-v-card text-v-muted",
            )}
          >
            20% off
          </span>
        </span>
      </button>
      <div className="grid w-full grid-cols-1 items-start gap-4 tab:grid-cols-2 desk:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard key={plan.name} plan={plan} yearly={yearly} />
        ))}
      </div>
    </div>
  );
}
