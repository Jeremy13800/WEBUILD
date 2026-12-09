import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { SimulatorProvider } from "@/features/simulator/state/context";
import { Simulator } from "@/features/simulator/components/simulator";

export const metadata: Metadata = {
  alternates: canonicalFor("/simulateur"),
  title: "Simulateur de site internet — Imaginez votre futur site",
  description:
    "Personnalisez votre identité visuelle, explorez différentes directions artistiques et visualisez votre futur site internet avant de demander un devis.",
};

export default function SimulatorPage() {
  return (
    <SimulatorProvider>
      <Simulator />
    </SimulatorProvider>
  );
}
