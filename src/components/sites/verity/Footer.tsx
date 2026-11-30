import { HOSTS, LUMA_URL, NAV_LINKS, SOCIALS, SPONSOR_FORM_URL, SUBMIT_PATH, VENUE_PHOTO_CREDIT } from "./links";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Event",
    name: "Navigation",
    links: [
      ...NAV_LINKS,
      { label: "Submit", href: SUBMIT_PATH },
      { label: "Luma event", href: LUMA_URL },
      { label: "Sponsor form", href: SPONSOR_FORM_URL },
    ],
  },
  { title: "Hosts", name: "Info", links: HOSTS },
  { title: "Socials", name: "Social", links: SOCIALS },
] as const;

export function Footer() {
  return (
    <footer className="flex flex-col items-center overflow-hidden bg-v-footer px-6 pt-12 pb-6 tab:px-10 tab:pt-24">
      <div className="flex w-full max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col items-start gap-8 tab:flex-row">
          <div className="flex w-full flex-col items-start gap-4 tab:flex-1">
            <Logo size="lg" />
            <p className="max-w-[260px] text-base leading-[1.45] text-v-muted">
              300 builders, one day, agents that work. Friday, December 18 at the WU Library &amp; Learning Center, Vienna.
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
        <div className="flex flex-col gap-2 text-base leading-[1.45] text-v-muted">
          <p className="flex flex-wrap items-center gap-[5px]">
            © 2026 Cursor Hackathon Vienna · Design based on Verity by
            <a href="https://x.com/kadircalik" className="text-white">
              Kadir Calik
            </a>
          </p>
          <p className="text-sm">
            Hero ASCII art based on{" "}
            <a href={VENUE_PHOTO_CREDIT.href} className="underline underline-offset-2 hover:text-white">
              “{VENUE_PHOTO_CREDIT.title}”
            </a>{" "}
            by {VENUE_PHOTO_CREDIT.author},{" "}
            <a href={VENUE_PHOTO_CREDIT.licenseHref} className="underline underline-offset-2 hover:text-white">
              {VENUE_PHOTO_CREDIT.license}
            </a>
            ; the ASCII rendering is shared under the same license.
          </p>
        </div>
      </div>
    </footer>
  );
}
