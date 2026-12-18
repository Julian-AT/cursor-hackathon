import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  EMBED_COLOR,
  OG_IMAGE,
  OG_IMAGE_ALT,
  OG_IMAGE_STATIC,
  PAGE_COLOR,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";

const onest = localFont({
  src: [
    { path: "../../public/sites/verity/fonts/onest-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/sites/verity/fonts/onest-500.woff2", weight: "500", style: "normal" },
    { path: "../../public/sites/verity/fonts/onest-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-onest",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s — ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: [...SITE_KEYWORDS],
  applicationName: SITE_NAME,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ ...OG_IMAGE, alt: OG_IMAGE_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ ...OG_IMAGE_STATIC, alt: OG_IMAGE_ALT }],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: PAGE_COLOR },
    { media: "(prefers-color-scheme: light)", color: PAGE_COLOR },
    { color: EMBED_COLOR },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${onest.variable} h-full bg-v-bg antialiased`}>
      <body className="flex min-h-full flex-col bg-v-bg">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
