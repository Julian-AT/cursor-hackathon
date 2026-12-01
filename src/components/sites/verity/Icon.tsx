import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

/** HugeIcons stroke icon with the site's defaults (20px, 1.5 stroke, current colour). */
export function Icon({ icon, size = 20, className }: { icon: IconSvgElement; size?: number; className?: string }) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={1.5} color="currentColor" className={className} aria-hidden="true" />;
}
