import type { Metadata } from "next";
import { EB_Garamond, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const garamond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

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
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${garamond.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-c-bg font-sans text-c-fg">{children}</body>
    </html>
  );
}
