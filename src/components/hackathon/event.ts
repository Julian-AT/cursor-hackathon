/** Event facts, all taken from the Luma event page. */
export const LUMA_URL = "https://luma.com/spacexai-vienna";
export const SPONSOR_FORM_URL = "https://forms.gle/rB7AuYYwmv6L7LC2A";

export const EVENT = {
  name: "Cursor Hackathon Vienna",
  dateLong: "Friday, December 18",
  venue: "WU Library & Learning Center",
  city: "Vienna",
  seats: 300,
  maxTeamSize: 4,
} as const;

export const NAV_LINKS = [
  { label: "About", href: "/#about" },
  { label: "Schedule", href: "/#schedule" },
  { label: "Credits", href: "/#credits" },
  { label: "FAQ", href: "/#faq" },
] as const;

export const DOMAINS = [
  "Business workflows",
  "Life sciences",
  "Biology",
  "Chemistry",
  "Engineering",
  "Web3",
] as const;

export const SCHEDULE = [
  { time: "10:00", label: "Doors open" },
  { time: "12:00", label: "Build starts", highlight: true },
  { time: "18:00", label: "Build ends", highlight: true },
  { time: "18:00–19:30", label: "Judging and food" },
  { time: "20:00", label: "Winners announced and demos" },
  { time: "20:00–21:00", label: "Networking" },
  { time: "21:30", label: "Event ends" },
] as const;

export const CREDITS = ["Grok models", "Cursor", "Grok Bot", "Mazed"] as const;

export const TICKET_ROLES = ["Hacker", "Judge", "Mentor", "Volunteer"] as const;

export const HOSTS = [
  { name: "Muhlis Olcay", href: "https://www.linkedin.com/in/muhlisss" },
  { name: "Abdul Basit Banbhan", href: "https://www.linkedin.com/in/abdulbasitbanbhan" },
  { name: "Daria Rybakova", href: "https://luma.com/user/usr-PNBM5r8qInWbrFu" },
  { name: "Crypto Club Vienna", href: "https://www.linkedin.com/company/crypto-club-vienna/" },
] as const;

export const ORGANIZER = { name: "SpaceXSI for Vienna, Austria", href: "https://luma.com/spacexsi-vienna" } as const;

export const CURSOR_SOCIALS = [
  { label: "X", href: "https://x.com/cursor_ai" },
  { label: "YouTube", href: "https://youtube.com/@cursor_ai" },
  { label: "LinkedIn", href: "https://linkedin.com/company/cursorai" },
] as const;

export const VENUE_PHOTO_CREDIT = {
  title: "Wien - Universitätsbibliothek der Wirtschaftsuniversität Wien",
  href: "https://commons.wikimedia.org/wiki/File:Wien_-_Universit%C3%A4tsbibliothek_der_Wirtschaftsuniversit%C3%A4t_Wien_(44608183642).jpg",
  author: "Fred Romero",
  license: "CC BY 2.0",
  licenseHref: "https://creativecommons.org/licenses/by/2.0/",
} as const;
