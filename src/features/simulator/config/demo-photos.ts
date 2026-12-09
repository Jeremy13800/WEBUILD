import type { IndustryId } from "../types";

/**
 * Visuels de démonstration par secteur (images illustratives générées par IA).
 *
 * Registre unique : chemins, cadrage et description de chaque visuel ne sont
 * définis qu'ici. Ils ne servent que de repli : une photographie importée par
 * le visiteur les remplace toujours, et le choix d'une direction artistique ne
 * les modifie pas (l'association se fait par secteur, jamais par direction).
 * Ils ne doivent jamais être présentés comme des réalisations, des locaux ou
 * des personnes réels, ni comme des photographies de clients.
 *
 * Sources (PNG 1672 × 941) archivées hors de `public/` ; seules les versions
 * WebP ci-dessous sont servies.
 */
export type DemoPhotoId =
  | "atelier-horizon"
  | "maison-sienne"
  | "studio-eclipse"
  | "commerce"
  | "immobilier"
  | "beaute-bien-etre"
  | "sport-coaching"
  | "tourisme-hebergement"
  | "conseil-services"
  | "sante-professions-liberales"
  | "automobile"
  | "associations"
  | "autre-activite";

export interface DemoPhoto {
  id: DemoPhotoId;
  /** 1600 × 900, WebP. */
  src: string;
  /** 800 × 450, WebP : mises en page étroites. */
  srcSmall: string;
  width: number;
  height: number;
  /** Point d'intérêt (object-position) : x fixe, y par défaut. */
  focus: { x: string; y: string };
  /** Description pour l'interface du configurateur (texte alternatif). */
  label: string;
  /**
   * Renfort du voile sombre (0 à 0,5) quand des textes sont posés sur la photo
   * (direction Signature) : réservé aux photographies claires, mesuré pour que
   * le titre, le surtitre et le texte d'accroche restent lisibles.
   */
  scrim: number;
  /** Visuel illustratif généré par intelligence artificielle (toujours vrai). */
  aiGenerated: true;
}

const BASE = "/images/simulator/demo";

const photo = (id: DemoPhotoId, industry: IndustryId, focus: DemoPhoto["focus"], label: string, scrim = 0): DemoPhoto & { industry: IndustryId } => ({
  id,
  industry,
  src: `${BASE}/${id}.webp`,
  srcSmall: `${BASE}/${id}-800.webp`,
  width: 1600,
  height: 900,
  focus,
  label,
  scrim,
  aiGenerated: true,
});

export const demoPhotos: readonly (DemoPhoto & { industry: IndustryId })[] = [
  photo("atelier-horizon", "artisanat", { x: "62%", y: "50%" }, "Villa contemporaine, béton, bois et lumière chaude"),
  photo("commerce", "commerce", { x: "28%", y: "55%" }, "Boutique contemporaine, comptoir en pierre et étagères de produits", 0.08),
  photo("maison-sienne", "restauration", { x: "58%", y: "62%" }, "Assiette gastronomique dans un restaurant chaleureux"),
  photo("immobilier", "immobilier", { x: "55%", y: "55%" }, "Séjour lumineux ouvert sur une terrasse avec piscine", 0.18),
  photo("beaute-bien-etre", "beaute", { x: "45%", y: "60%" }, "Cabine de soins chaleureuse, table de massage et lumière douce", 0.12),
  photo("sport-coaching", "sport", { x: "45%", y: "55%" }, "Salle d'entraînement équipée, baignée de lumière naturelle"),
  photo("studio-eclipse", "photo", { x: "62%", y: "30%" }, "Portrait artistique en noir et blanc"),
  photo("tourisme-hebergement", "tourisme", { x: "50%", y: "55%" }, "Terrasse méditerranéenne en pierre, vue sur la mer", 0.12),
  photo("conseil-services", "conseil", { x: "55%", y: "55%" }, "Bureau professionnel en bois sombre, lumière de fin de journée"),
  photo("sante-professions-liberales", "sante", { x: "55%", y: "55%" }, "Cabinet de consultation lumineux et accueillant", 0.18),
  photo("automobile", "auto", { x: "80%", y: "60%" }, "Showroom automobile, berline sportive grise au premier plan"),
  photo("associations", "associations", { x: "50%", y: "30%" }, "Groupe de personnes travaillant ensemble autour d'une table"),
  photo("autre-activite", "autre", { x: "55%", y: "50%" }, "Atelier créatif polyvalent, grande table de travail et bibliothèque", 0.06),
];

/** Visuel de démonstration du secteur (chaque secteur en possède un). */
export function demoPhotoFor(industry: IndustryId): DemoPhoto | null {
  return demoPhotos.find((p) => p.industry === industry) ?? null;
}

export const DEMO_PHOTO_DISCLAIMER = "Visuels illustratifs générés par intelligence artificielle : ce ne sont ni des réalisations ni des photographies de clients.";
