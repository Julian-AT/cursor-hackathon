import Link from "next/link";
import { cn } from "@/lib/utils";

/** The cube of the Grok Build lockup. */
const CUBE_PATH = "M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.64,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.64-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z";

/**
 * GROK BUILD in the lockup's lettering: R, O and U are the brand wordmark's outlines, G is its C with a stem and bar,
 * and K, B, I, L, D are drawn with its cap height (138.08–408.6), 56.07 vertical and 49.93 horizontal strokes and the
 * C's curves. Each letter is placed by its x offset.
 */
const LETTERS = [
  { tx: 0.0, parts: ["M722.44,138.08h90.64v49.93h-87.57c-47.24,0-84.11,27.27-84.11,84.88s36.87,84.88,84.11,84.88h87.57v49.93h-94.48c-79.12,0-135.19-46.47-135.19-134.8s59.91-134.8,139.03-134.8v-.02Z", "M757.01,251.38L813.08,251.38L813.08,407.7L757.01,407.7Z", "M700,251.38L813.08,251.38L813.08,301.31L700,301.31Z"] },
  { tx: -297.97, parts: ["M1390.32,214.5c0,29.96-17.28,53-40.33,62.99v.77c24.2,3.46,36.49,20.74,36.87,44.17l1.15,85.26h-56.07l-1.15-76.04c-.38-16.9-10.37-27.27-30.34-27.27h-93.33v103.31h-56.07V138.08h154.78c50.7,0,84.49,25.73,84.49,76.43h0ZM1333.86,222.19c0-23.04-12.29-35.72-35.33-35.72h-91.41v71.43h92.17c21.12,0,34.57-12.67,34.57-35.72h0Z"] },
  { tx: -550.24, parts: ["M1822.77,133.47c84.49,0,137.88,54.15,137.88,139.03s-55.69,139.8-140.18,139.8-137.88-54.92-137.88-139.8,55.69-139.03,140.18-139.03ZM1902.65,272.88c0-56.84-33.03-90.25-81.04-90.25s-81.04,33.41-81.04,90.25,33.03,90.25,81.04,90.25,81.04-33.41,81.04-90.25Z"] },
  { tx: 1450.41, parts: ["M0.00,138.08L56.07,138.08L56.07,408.60L0.00,408.60Z", "M54.07,250.00L170.08,138.08L252.00,138.08L54.07,322.00Z", "M64.94,241.62L140.18,241.62L252.00,408.60L176.75,408.60Z"] },
  { tx: 1822.91, parts: ["M0,138.08L56.07,138.08L56.07,408.6L0,408.6Z", "M0,138.08H120c44.46,0,75.96,26.17,75.96,75.96s-31.5,75.96,-75.96,75.96H0ZM56.07,188.01H123.07c13.98,0,24.88,8.36,24.88,26.03s-10.9,26.03,-24.88,26.03H56.07Z", "M0,240.07H128c49.32,0,84.27,29.03,84.27,84.27s-34.95,84.27,-84.27,84.27H0ZM56.07,290H131.07c18.64,0,33.19,11.03,33.19,34.34s-14.55,34.34,-33.19,34.34H56.07Z"] },
  { tx: 1216.01, parts: ["M859.17,138.08h56.07v164.76c0,41.09,18.82,60.3,62.99,60.3s62.99-19.2,62.99-60.3v-164.76h56.07v176.28c0,59.91-38.02,97.94-119.06,97.94s-119.06-38.41-119.06-98.32v-175.9h0Z"] },
  { tx: 2353.3, parts: ["M0,138.08L56.07,138.08L56.07,408.6L0,408.6Z"] },
  { tx: 2449.37, parts: ["M0,138.08L56.07,138.08L56.07,408.6L0,408.6Z", "M0,358.67L205,358.67L205,408.6L0,408.6Z"] },
  { tx: 2694.37, parts: ["M0,138.08H115c79.12,0,135.19,46.6,135.19,135.26s-56.07,135.26-135.19,135.26H0ZM56.07,188.01H118.07c47.24,0,84.11,27.27,84.11,85.25s-36.87,85.25-84.11,85.25H56.07Z"] },
] as const;
const VIEWBOX = "0 0 2944.56 532.09";

const SIZES = { md: "h-6", lg: "h-8" } as const;

/** The Grok Build cube alone, transparent, in the current text colour. */
export function GrokBuildMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 466.73 532.09" className={className} fill="currentColor" aria-hidden="true">
      <path d={CUBE_PATH} />
    </svg>
  );
}

/** The Grok Build lockup: the cube and the GROK BUILD wordmark. */
export function Logo({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) {
  return (
    <Link href="/" aria-label="Grok Build Hackathon Vienna home" className={cn("flex items-center text-[#ededed]", className)}>
      <svg viewBox={VIEWBOX} className={cn("w-auto shrink-0", SIZES[size])} fill="currentColor" aria-hidden="true">
        <path d={CUBE_PATH} />
        {LETTERS.map((letter) => (
          <g key={letter.tx} transform={`translate(${letter.tx} 0)`} fillRule="evenodd">
            {letter.parts.map((d) => (
              <path key={d.slice(0, 24)} d={d} />
            ))}
          </g>
        ))}
      </svg>
    </Link>
  );
}
