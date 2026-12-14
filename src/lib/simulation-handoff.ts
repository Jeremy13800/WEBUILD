/**
 * Passage d'une configuration du simulateur vers le formulaire de contact.
 *
 * Écrite seulement quand la personne le demande (bouton du récapitulatif), dans
 * le stockage de session du navigateur : elle disparaît avec l'onglet et ne
 * contient ni coordonnées ni photographies. Toujours revalidée à la lecture,
 * puis à nouveau par le serveur.
 */
import { validateConfiguration } from "@/features/simulator/schemas/configuration";
import { mediaSummary } from "@/features/simulator/schemas/quote";
import { getDirection } from "@/features/simulator/config/directions";
import { featureLabel, isAdvancedFeature } from "@/features/simulator/config/features";
import { getFontPair } from "@/features/simulator/config/fonts";
import { getIndustry } from "@/features/simulator/config/industries";
import { sectionLabel, siteTypeRegistry } from "@/features/simulator/config/sections";
import type { ContactSimulation } from "@/lib/contact-email";
import { HANDOFF_KEY } from "@/lib/simulation-session";

export { HANDOFF_KEY, clearHandoff, sessionStore } from "@/lib/simulation-session";

export function writeHandoff(storage: Pick<Storage, "setItem"> | null, simulation: ContactSimulation): boolean {
  if (!storage) return false;
  try {
    storage.setItem(HANDOFF_KEY, JSON.stringify(simulation));
    return true;
  } catch {
    return false;
  }
}

export function readHandoff(storage: Pick<Storage, "getItem"> | null): ContactSimulation | null {
  try {
    const raw = storage?.getItem(HANDOFF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { configuration?: unknown; media?: unknown };
    const configuration = validateConfiguration(parsed.configuration);
    const media = mediaSummary(parsed.media);
    return configuration.ok && media ? { configuration: configuration.value, media } : null;
  } catch {
    return null;
  }
}

function sectorOf({ configuration: c }: ContactSimulation) {
  return c.business.industry === "autre" ? c.business.customIndustry : getIndustry(c.business.industry).label;
}

/** Champs du formulaire que la configuration permet de préremplir (tous restent modifiables). */
export function prefillFromSimulation(simulation: ContactSimulation) {
  const c = simulation.configuration;
  const prestations: string[] = [c.structure.type === "refonte" ? "Refonte d'un site existant" : "Création d'un site internet"];
  if (c.structure.type === "specifique" || c.features.some(isAdvancedFeature)) prestations.push("Développement sur mesure");
  return {
    prestations,
    secteur: sectorOf(simulation).slice(0, 120),
    entreprise: c.business.name.slice(0, 120),
    description: c.business.description.slice(0, 3000),
  };
}

/** Résumé affiché dans le formulaire : ce qui part avec la demande. */
export function describeSimulation(simulation: ContactSimulation) {
  const c = simulation.configuration;
  const direction = getDirection(c.direction);
  return {
    title: [c.business.name, sectorOf(simulation)].filter(Boolean).join(" · "),
    direction: `${direction.number} ${direction.name}`,
    colors: [c.brand.primary, c.brand.secondary, c.brand.accent],
    details: [
      ["Typographie", getFontPair(c.brand.fontPair).label],
      ["Couleurs", `${c.brand.primary} · ${c.brand.secondary} · ${c.brand.accent}`],
      ["Type de site", siteTypeRegistry.find((t) => t.id === c.structure.type)?.label ?? c.structure.type],
      ["Sections", c.structure.sections.map(sectionLabel).join(", ")],
      ["Fonctionnalités", c.features.map(featureLabel).join(", ") || "Aucune"],
    ] as const,
  };
}
