import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { getShowcase } from "@/lib/showcase.server";
import { Hero } from "@/components/home/hero";
import { Projects } from "@/components/home/projects";
import { Services } from "@/components/home/services";
import { Philosophy } from "@/components/home/philosophy";
import { Method } from "@/components/home/method";
import { Sectors } from "@/components/home/sectors";
import { About } from "@/components/home/about";
import { Contact } from "@/components/home/contact";

export const metadata: Metadata = {
  alternates: canonicalFor("/"),
};

export default function HomePage() {
  // Seuls les projets autorisés sortent en public (voir lib/showcase.ts).
  const projects = getShowcase();

  return (
    <>
      <Hero projects={projects} />
      <Projects projects={projects} />
      <Services />
      <Philosophy />
      <Method />
      <Sectors />
      <About />
      <Contact />
    </>
  );
}
