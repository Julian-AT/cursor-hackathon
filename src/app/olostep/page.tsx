import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import { AsciiGlobe } from "@/components/olostep/AsciiGlobe";

const geistMono = localFont({
  src: "../../../public/sites/olostep/fonts/geist-mono.woff2",
  weight: "100 900",
  display: "swap",
});

const roboto = localFont({
  src: "../../../public/sites/olostep/fonts/roboto.woff2",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Olostep is hiring",
  alternates: { canonical: "/olostep" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#ffffff",
};

/**
 * A 16:9 promo slide for Olostep: their homepage hero background with the wordmark, "We are hiring", the tagline,
 * a spinning ASCII globe and a QR code to their careers page. Sizes are in 1920x1080 pixels times --u, so the slide scales to any screen.
 */
export default function OlostepPage() {
  return (
    <main
      className={`${roboto.className} fixed inset-0 grid place-items-center overflow-hidden bg-white text-[#26251E] [--u:min(100vw/1920,100dvh/1080)]`}
    >
      <div className="relative h-[calc(1080*var(--u))] w-[calc(1920*var(--u))]">
        <div
          aria-hidden
          className="absolute inset-x-0 top-[calc(50*var(--u))] h-[calc(1030*var(--u))] bg-[url(/sites/olostep/hero-bg-corner.jpg)] bg-cover bg-center"
        />
        <section className="absolute inset-x-[calc(345*var(--u))] top-[calc(130*var(--u))] bottom-[calc(60*var(--u))] flex flex-col items-center justify-center text-center">
          <Image
            src="/sites/olostep/wordmark-navy.svg"
            alt="Olostep"
            width={341}
            height={102}
            loading="eager"
            className="h-[calc(48*var(--u))] w-auto"
          />
          <h1 className="m-0 mt-[calc(24*var(--u))] font-[Arial,Helvetica,sans-serif] text-[calc(96*var(--u))] leading-none font-normal tracking-[-0.03em] [text-box:trim-both_cap_alphabetic]">
            We are <span className="text-[#1369E6]">hiring</span>
          </h1>
          <p className="m-0 mt-[calc(30*var(--u))] font-[Arial,Helvetica,sans-serif] text-[calc(40*var(--u))] leading-tight font-normal tracking-[-0.02em] text-balance [text-box:trim-both_cap_alphabetic]">
            Web data infrastructure{" "}
            <span className="text-[#1369E6]">for&nbsp;AI</span>
          </p>
          <p className="m-0 mt-[calc(20*var(--u))] text-[calc(28*var(--u))] leading-snug text-[#737373] [text-box:trim-both_cap_alphabetic]">
            Apply at{" "}
            <a
              href="https://www.olostep.com/careers"
              className="text-[#1369E6] underline decoration-[#1369E6]/30 decoration-[calc(2*var(--u))] underline-offset-[0.2em]"
            >
              olostep.com/careers
            </a>
          </p>
          <AsciiGlobe
            fontFamily={geistMono.style.fontFamily}
            color="#26251E"
            className="mt-[calc(32*var(--u))] size-[calc(440*var(--u))] shrink-0"
          />
        </section>
        <Image
          src="/sites/olostep/careers-qr.svg"
          alt="QR code linking to olostep.com/careers"
          width={37}
          height={37}
          className="absolute right-[calc(48*var(--u))] bottom-[calc(48*var(--u))] size-[calc(280*var(--u))] rounded-[calc(24*var(--u))] border-[calc(1.5*var(--u))] border-[#E5E5E5] bg-[#FAF9F7] p-[calc(8*var(--u))]"
        />
      </div>
    </main>
  );
}
