import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { getShowcase } from "@/lib/showcase.server";
import { Hero } from "@/components/home/hero";
import { SimulatorPreview } from "@/components/home/simulator-preview";
import { Projects } from "@/components/home/projects";
import { Atelier } from "@/components/home/atelier";
import { Construction } from "@/components/home/construction";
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
      <Hero />
      <SimulatorPreview />
      <Projects projects={projects} />
      <Atelier />
      <Construction />
      <About />
      <Contact />
    </>
  );
}
