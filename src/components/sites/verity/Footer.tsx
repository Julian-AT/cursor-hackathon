import { HOSTS, LUMA_URL, NAV_LINKS, SOCIALS, SPONSOR_FORM_URL, SUBMIT_PATH, VENUE_PHOTO_CREDIT } from "./links";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Event",
    links: [...NAV_LINKS, { label: "Submit", href: SUBMIT_PATH }, { label: "Luma event", href: LUMA_URL }, { label: "Sponsor form", href: SPONSOR_FORM_URL }],
  },
  { title: "Hosts", links: HOSTS },
  { title: "Socials", links: SOCIALS },
] as const;

const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});

export function Footer() {
  return (
    <footer className="border-t border-v-line px-5 pt-14 pb-8 tab:pt-20">
      <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-14">
        <div className="grid gap-10 tab:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="flex flex-col items-start gap-4">
            <Logo />
            <p className="max-w-[34ch] text-sm leading-[1.6] text-v-muted">
              300 builders, one day, agents that work. Friday, December 18 at the WU Library &amp; Learning Center, Vienna.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
              <p className="text-sm leading-5 text-v-faint">{column.title}</p>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} {...external(link.href)} className="text-sm leading-5 text-v-muted transition-colors duration-150 hover:text-v-fg">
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
            © 2026 Cursor Hackathon Vienna · Design based on Verity by{" "}
            <a href="https://x.com/kadircalik" className="underline underline-offset-2 hover:text-v-fg">
              Kadir Calik
            </a>
            . Cursor logos from cursor.com; SpaceX wordmark via Wikimedia Commons; plugin glyphs from Simple Icons and the Cursor Marketplace.
          </p>
          <p>
            Hero ASCII art based on{" "}
            <a href={VENUE_PHOTO_CREDIT.href} className="underline underline-offset-2 hover:text-v-fg">
              “{VENUE_PHOTO_CREDIT.title}”
            </a>{" "}
            by {VENUE_PHOTO_CREDIT.author},{" "}
            <a href={VENUE_PHOTO_CREDIT.licenseHref} className="underline underline-offset-2 hover:text-v-fg">
              {VENUE_PHOTO_CREDIT.license}
            </a>
            ; the ASCII rendering is shared under the same license.
          </p>
        </div>
      </div>
    </footer>
  );
}
