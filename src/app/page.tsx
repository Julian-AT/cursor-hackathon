import { HOSTS, LUMA_URL } from "@/components/sites/verity/links";
import { VerityPage } from "@/components/sites/verity/VerityPage";
import { EVENT_END, EVENT_START, OG_IMAGE_STATIC, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

/** schema.org Event, so search engines can show the date, venue and free tickets. */
const EVENT_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: SITE_URL,
  image: [`${SITE_URL}${OG_IMAGE_STATIC.url}`],
  startDate: EVENT_START,
  endDate: EVENT_END,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  inLanguage: "en",
  isAccessibleForFree: true,
  maximumAttendeeCapacity: 300,
  location: {
    "@type": "Place",
    name: "WU Library & Learning Center",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Welthandelsplatz 1",
      postalCode: "1020",
      addressLocality: "Vienna",
      addressCountry: "AT",
    },
  },
  offers: {
    "@type": "Offer",
    url: LUMA_URL,
    price: 0,
    priceCurrency: "EUR",
    availability: "https://schema.org/InStock",
  },
  organizer: HOSTS.map((host) => ({
    "@type": host.href.includes("/company/") ? "Organization" : "Person",
    name: host.label,
    url: host.href,
  })),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(EVENT_JSON_LD).replace(/</g, "\\u003c") }}
      />
      <VerityPage />
    </>
  );
}
