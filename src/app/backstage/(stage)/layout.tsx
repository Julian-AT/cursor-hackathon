import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/components/sites/verity/verity.css";

export const metadata: Metadata = {
  title: { default: "Backstage", template: "%s · Backstage" },
  robots: { index: false, follow: false },
};

/** Full-screen pages without the sidebar (reveal, MC sheet). Every page checks access itself. */
export default function StageLayout({ children }: { children: ReactNode }) {
  return <div className="dark min-h-dvh bg-background font-sans text-foreground print:bg-white print:text-black">{children}</div>;
}
