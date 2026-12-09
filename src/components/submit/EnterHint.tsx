import { Kbd } from "@/components/ui/kbd";

/** "press Enter ↵" next to a confirm button; hidden on phones, where there is no Enter habit. */
export function EnterHint() {
  return (
    <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
      press <Kbd>Enter ↵</Kbd>
    </span>
  );
}
