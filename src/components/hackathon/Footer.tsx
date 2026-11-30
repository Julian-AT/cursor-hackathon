import { CURSOR_SOCIALS, HOSTS, LUMA_URL, NAV_LINKS, ORGANIZER, SPONSOR_FORM_URL, VENUE_PHOTO_CREDIT } from "./event";
import { Wordmark } from "./Header";
import { Container } from "./Section";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function Column({ title, links }: { title: string; links: readonly { label: string; href: string }[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-sm text-c-sec">{title}</p>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          {...(l.href.startsWith("http") ? external : {})}
          className="text-sm text-c-fg transition-colors hover:text-c-sec"
        >
          {l.label}
        </a>
      ))}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-c-border py-12 tab:py-16">
      <Container className="flex flex-col gap-12">
        <div className="grid gap-10 tab:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-3">
            <Wordmark />
            <p className="max-w-[32ch] text-sm text-c-sec">
              Presented by{" "}
              <a href={ORGANIZER.href} {...external} className="text-c-fg hover:underline">
                {ORGANIZER.name}
              </a>
              .
            </p>
          </div>
          <Column title="Event" links={[...NAV_LINKS, { label: "Submit", href: "/submit" }]} />
          <Column title="Hosts" links={HOSTS.map((h) => ({ label: h.name, href: h.href }))} />
          <Column
            title="Links"
            links={[
              { label: "Luma event", href: LUMA_URL },
              { label: "Sponsor form", href: SPONSOR_FORM_URL },
              ...CURSOR_SOCIALS.map((s) => ({ label: `Cursor on ${s.label}`, href: s.href })),
            ]}
          />
        </div>
        <p className="text-xs leading-5 text-c-tertiary">
          ASCII art based on{" "}
          <a href={VENUE_PHOTO_CREDIT.href} {...external} className="underline underline-offset-2">
            “{VENUE_PHOTO_CREDIT.title}”
          </a>{" "}
          by {VENUE_PHOTO_CREDIT.author},{" "}
          <a href={VENUE_PHOTO_CREDIT.licenseHref} {...external} className="underline underline-offset-2">
            {VENUE_PHOTO_CREDIT.license}
          </a>
          , cropped and converted to characters.
        </p>
      </Container>
    </footer>
  );
}
