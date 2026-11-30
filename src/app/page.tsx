import { Footer } from "@/components/hackathon/Footer";
import { Header } from "@/components/hackathon/Header";
import { Hero } from "@/components/hackathon/Hero";
import { About, Credits, Faq, FinalCta, Join, Prizes, Schedule } from "@/components/hackathon/Sections";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <About />
        <Schedule />
        <Credits />
        <Join />
        <Prizes />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
