import { cn } from "@/lib/utils";

/** A soft beam of light that sweeps in from the top left and then drifts slowly. */
export function Spotlight({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="pd-spotlight absolute -top-[40%] -left-[25%] h-[110%] w-[95%] origin-top-left rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(237,237,237,0.16)_0%,rgba(237,237,237,0.05)_40%,transparent_70%)] will-change-transform" />
    </div>
  );
}
