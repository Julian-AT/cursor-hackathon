import type { MetadataRoute } from "next";
import { PAGE_COLOR, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Grok Build Hackathon",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "browser",
    background_color: PAGE_COLOR,
    theme_color: PAGE_COLOR,
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon.png", type: "image/png", sizes: "180x180" },
    ],
  };
}
