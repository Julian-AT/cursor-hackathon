/** Pages outside the cloned homepage stay on the source site. */
export const SOURCE_ORIGIN = "https://verity-template.framer.website";

export const sourceUrl = (path: string) => `${SOURCE_ORIGIN}${path}`;

export const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Blog", href: sourceUrl("/blog#hero") },
  { label: "Changelog", href: sourceUrl("/changelog#hero") },
] as const;

export const SIGN_IN_URL = sourceUrl("/sign-in");
export const CONTACT_URL = sourceUrl("/contact");
