import { sourceUrl } from "./links";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Navigation",
    name: "Navigation",
    links: [
      { label: "Features", href: "#features" },
      { label: "Use Cases", href: "#use-cases" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
      { label: "Blog", href: sourceUrl("/blog#hero") },
      { label: "Changelog", href: sourceUrl("/changelog#hero") },
    ],
  },
  {
    title: "Information",
    name: "Info",
    links: [
      { label: "Contact", href: sourceUrl("/contact") },
      { label: "Privacy Policy", href: sourceUrl("/legal/privacy-policy") },
      { label: "Terms of Service", href: sourceUrl("/legal/terms-of-service") },
      { label: "404", href: sourceUrl("/404") },
      { label: "Waitlist", href: sourceUrl("/waitlist") },
      { label: "Design System", href: sourceUrl("/design-system") },
    ],
  },
  {
    title: "Socials",
    name: "Social",
    links: [
      { label: "X (Twitter)", href: "https://x.com/kadircalik" },
      { label: "LinkedIn", href: "https://linkedin.com" },
      { label: "Instagram", href: "https://instagram.com" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="flex flex-col items-center overflow-hidden bg-v-footer px-6 pt-12 pb-6 tab:px-10 tab:pt-24">
      <div className="flex w-full max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col items-start gap-8 tab:flex-row">
          <div className="flex w-full flex-col items-start gap-4 tab:flex-1">
            <Logo size="lg" />
            <p className="max-w-[260px] text-base leading-[1.45] text-v-muted">
              The AI platform that automates your busywork — so your team can focus on what matters.
            </p>
          </div>
          <div className="grid w-full auto-rows-fr grid-cols-2 items-start gap-6 tab:flex tab:flex-[2]">
            {COLUMNS.map((column) => (
              <nav
                key={column.title}
                data-framer-name={column.name}
                aria-label={column.title}
                className="flex flex-col items-start gap-4 tab:flex-1"
              >
                <p className="text-lg leading-[1.4] text-white">{column.title}</p>
                <ul className="flex flex-col items-start gap-3">
                  {column.links.map((link) => (
                    <li key={link.label} className="text-base leading-[1.45]">
                      <a href={link.href} className="text-v-muted hover:text-white">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <p className="flex items-center gap-[5px] text-base leading-[1.45] text-v-muted">
          © 2026 Verity by
          <a href="https://x.com/kadircalik" className="text-white">
            Kadir Calik
          </a>
        </p>
      </div>
    </footer>
  );
}
