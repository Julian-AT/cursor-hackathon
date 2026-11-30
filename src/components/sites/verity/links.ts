/** Template pages that were not part of the clone stay on the source site. */
export const SOURCE_ORIGIN = "https://verity-template.framer.website";

export const sourceUrl = (path: string) => `${SOURCE_ORIGIN}${path}`;
export const CONTACT_URL = sourceUrl("/contact");

/** Event facts below are taken from the Luma event page. */
export const LUMA_URL = "https://luma.com/spacexai-vienna";
export const SPONSOR_FORM_URL = "https://forms.gle/rB7AuYYwmv6L7LC2A";
export const SUBMIT_PATH = "/submit";

export const NAV_LINKS = [
  { label: "About", href: "/#features" },
  { label: "Schedule", href: "/#how-it-works" },
  { label: "Tickets", href: "/#benefits" },
  { label: "FAQ", href: "/#faq" },
] as const;

export const HOSTS = [
  { label: "Muhlis Olcay", href: "https://www.linkedin.com/in/muhlisss" },
  { label: "Abdul Basit Banbhan", href: "https://www.linkedin.com/in/abdulbasitbanbhan" },
  { label: "Daria Rybakova", href: "https://luma.com/user/usr-PNBM5r8qInWbrFu" },
  { label: "Crypto Club Vienna", href: "https://www.linkedin.com/company/crypto-club-vienna/" },
] as const;

export const SOCIALS = [
  { label: "Cursor on X", href: "https://x.com/cursor_ai" },
  { label: "Cursor on YouTube", href: "https://youtube.com/@cursor_ai" },
  { label: "Cursor on LinkedIn", href: "https://linkedin.com/company/cursorai" },
  { label: "SpaceXSI Vienna", href: "https://luma.com/spacexsi-vienna" },
] as const;

export const VENUE_PHOTO_CREDIT = {
  title: "Wien - Universitätsbibliothek der Wirtschaftsuniversität Wien",
  href: "https://commons.wikimedia.org/wiki/File:Wien_-_Universit%C3%A4tsbibliothek_der_Wirtschaftsuniversit%C3%A4t_Wien_(44608183642).jpg",
  author: "Fred Romero",
  license: "CC BY 2.0",
  licenseHref: "https://creativecommons.org/licenses/by/2.0/",
} as const;
