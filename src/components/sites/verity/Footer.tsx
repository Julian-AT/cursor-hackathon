import {
  CONTACT_URL,
  HOSTS,
  LUMA_URL,
  NAV_LINKS,
  SOCIALS,
  SPONSOR_FORM_URL,
  VENUE_URL,
} from "./links";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Event",
    links: [...NAV_LINKS],
  },
  {
    title: "Sponsors",
    links: [
      { label: "Luma event", href: LUMA_URL },
      { label: "Sponsor form", href: SPONSOR_FORM_URL },
      { label: "Venue", href: VENUE_URL },
      { label: "Contact", href: CONTACT_URL },
    ],
  },
  { title: "Hosts", links: HOSTS },
  { title: "Socials", links: SOCIALS },
] as const;

const external = (href: string) =>
  href.startsWith("http")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

export function Footer() {
  return (
    <footer className="border-t border-v-line px-5 pt-14 pb-8 tab:pt-20">
      <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-14">
        <div className="grid gap-10 tab:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]">
          <div className="flex flex-col items-start gap-4">
            <Logo />
            <p className="max-w-[34ch] text-sm leading-[1.6] text-v-muted">
              300 builders, one day, agents that work. Friday, December 18 at
              the WU Library &amp; Learning Center, Vienna.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className="flex flex-col gap-3"
            >
              <p className="text-sm leading-5 text-v-faint">{column.title}</p>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      {...external(link.href)}
                      className="text-sm leading-5 text-v-muted transition-colors duration-150 hover:text-v-fg"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-v-line pt-6 text-xs leading-5 text-v-faint">
          <p>
            © 2026 Grok Build Hackathon Vienna · Designed by{" "}
            <a
              href="https://www.julianschmidt.cv/"
              className="underline underline-offset-2 hover:text-v-fg"
            >
              Julian Schmidt
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
