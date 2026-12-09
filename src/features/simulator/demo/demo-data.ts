import { defaultConfiguration } from "../schemas/configuration";
import { getDirection } from "../config/directions";
import { demoPhotoFor } from "../config/demo-photos";
import type { DemoPhoto } from "../config/demo-photos";
import { getIndustry } from "../config/industries";
import type { DirectionId, IndustryId, MediaState, SimulatorConfiguration } from "../types";

/**
 * Trois univers fictifs pour la démonstration de l'introduction.
 * Ce sont de vraies configurations du moteur d'aperçu : la démonstration ne
 * montre rien que le configurateur ne sache produire. Entreprises inventées,
 * aucun avis, aucune certification, aucune réalisation affirmée.
 */
export interface DemoUniverse {
  id: "horizon" | "sienne" | "eclipse";
  /** Nom de l'entreprise fictive. */
  name: string;
  /** Activité affichée dans le panneau (libellé du secteur du configurateur). */
  sector: string;
  /** Domaine de démonstration réservé (.example) : n'existe pas. */
  domain: string;
  photo: DemoPhoto | null;
  /** Ambiance de la direction artistique. */
  mood: string;
  paletteName: string;
  config: SimulatorConfiguration;
  /** Pastilles du panneau : couleur principale, fond, accent. */
  swatches: readonly [string, string, string];
}

function build(input: {
  id: DemoUniverse["id"];
  name: string;
  mood: string;
  paletteName: string;
  industry: IndustryId;
  domain: string;
  subheadline: string;
  services: [string, string, string];
  direction: DirectionId;
  colors: { primary: string; secondary: string; accent: string };
  headline: string;
  cta: string;
}): DemoUniverse {
  const base = defaultConfiguration();
  const dir = getDirection(input.direction);
  const config: SimulatorConfiguration = {
    ...base,
    business: { ...base.business, name: input.name, industry: input.industry, customIndustry: "" },
    direction: input.direction,
    brand: { ...input.colors, paletteId: null, fontPair: dir.fontPair },
    content: {
      ...base.content,
      headline: input.headline,
      subheadline: input.subheadline,
      ctaLabel: input.cta,
      services: input.services.map((title) => ({ title, text: "" })),
    },
    // Pas de fonctionnalités flottantes : l'aperçu reste sobre et lisible.
    features: [],
  };
  return {
    id: input.id,
    name: input.name,
    sector: getIndustry(input.industry).label,
    domain: input.domain,
    photo: demoPhotoFor(input.industry),
    mood: input.mood,
    paletteName: input.paletteName,
    config,
    swatches: [input.colors.primary, input.colors.secondary, input.colors.accent],
  };
}

export const DEMO_UNIVERSES: readonly DemoUniverse[] = [
  build({
    id: "horizon",
    name: "Atelier Horizon",
    mood: "Premium · sombre · immersive",
    paletteName: "Graphite et beige",
    industry: "artisanat",
    domain: "atelier-horizon.example",
    subheadline: "Atelier Horizon imagine et réalise des habitats contemporains, du premier croquis à la dernière finition.",
    services: ["Conception", "Rénovation", "Aménagements extérieurs"],
    direction: "signature",
    colors: { primary: "#d9c6a3", secondary: "#2a2926", accent: "#f2eee6" },
    headline: "Des espaces pensés pour durer.",
    cta: "Parler de votre projet",
  }),
  build({
    id: "sienne",
    name: "Maison Sienne",
    mood: "Éditoriale · chaleureuse · raffinée",
    paletteName: "Terracotta et crème",
    industry: "restauration",
    domain: "maison-sienne.example",
    subheadline: "Une cuisine de saison, généreuse et sincère, servie dans un cadre chaleureux.",
    services: ["Menu du moment", "Carte des vins", "Événements privés"],
    direction: "editorial",
    colors: { primary: "#a9472a", secondary: "#f1e5d1", accent: "#3a2418" },
    headline: "Le goût des choses bien faites.",
    cta: "Voir la carte",
  }),
  build({
    id: "eclipse",
    name: "Studio Éclipse",
    mood: "Minimaliste · artistique · élégante",
    paletteName: "Noir, blanc et gris doux",
    industry: "photo",
    domain: "studio-eclipse.example",
    subheadline: "Portraits, lumière et regard d'auteur : Studio Éclipse raconte vos instants avec sensibilité.",
    services: ["Portraits", "Éditorial", "Événements"],
    direction: "minimal",
    colors: { primary: "#161616", secondary: "#e9e8e4", accent: "#8c8c86" },
    headline: "Chaque instant mérite son histoire.",
    cta: "Découvrir le portfolio",
  }),
];

export const DEMO_MEDIA: MediaState = { logo: null, hero: null, extras: [] };

/** Durée d'un univers (ms) : la barre de progression et le changement de site se terminent ensemble. */
export const CYCLE_MS = 7200;
/**
 * Préparation du prochain univers, AVANT l'échéance : le panneau se construit ligne par ligne
 * (activité, nom, palette, direction) pendant la fin du cycle courant, puis les aperçus (ordinateur
 * ET mobile) basculent à l'instant exact où la barre se termine : aucun temps mort.
 */
export const PRE_AUTO_MS = 1850;
/** Sélection manuelle : préparation plus courte avant la bascule. */
export const PRE_MANUAL_MS = 800;
/** Nombre de lignes du panneau construites avant la bascule. */
export const BUILD_ROWS = 4;

/** Ligne du panneau atteinte (0 à BUILD_ROWS - 1) pour une progression de préparation de 0 à 1. */
export function buildStep(progress: number): number {
  return Math.max(0, Math.min(BUILD_ROWS - 1, Math.floor(progress * BUILD_ROWS)));
}
