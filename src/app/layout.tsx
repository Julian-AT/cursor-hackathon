import type { Metadata } from "next";
import { Krona_One } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const onest = localFont({
  src: [
    { path: "../../public/sites/verity/fonts/onest-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/sites/verity/fonts/onest-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-onest",
  display: "swap",
});

const inter = localFont({
  src: [{ path: "../../public/sites/verity/fonts/inter-500-latin.woff2", weight: "500", style: "normal" }],
  variable: "--font-inter-local",
  display: "swap",
});

const kronaOne = Krona_One({ weight: "400", subsets: ["latin"], variable: "--font-krona-one", display: "swap" });

export const metadata: Metadata = {
  title: "Cursor Hackathon Vienna — December 18, WU Library & Learning Center",
  description:
    "300 builders take over the WU Library & Learning Center for one day to build AI agents that work. Friday, December 18, Vienna.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${onest.variable} ${inter.variable} ${kronaOne.variable} h-full bg-v-bg antialiased`}>
      <body className="flex min-h-full flex-col bg-v-bg">{children}</body>
    </html>
  );
}
