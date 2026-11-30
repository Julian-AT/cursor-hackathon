import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Verity — AI automation Template for Framer",
  description:
    "An all-in-one platform to build AI agents and run your operations without limits.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${onest.variable} ${inter.variable} h-full bg-v-bg antialiased`}>
      <body className="flex min-h-full flex-col bg-v-bg">{children}</body>
    </html>
  );
}
