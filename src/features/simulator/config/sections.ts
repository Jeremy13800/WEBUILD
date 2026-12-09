import type { SectionId, SiteType } from "../types";

export interface SectionDef {
  id: SectionId;
  label: string;
  hint: string;
  /** Toujours présente et placée en tête. */
  locked?: boolean;
}

export const sectionRegistry: readonly SectionDef[] = [
  { id: "accueil", label: "Accueil", hint: "Premier écran du site", locked: true },
  { id: "presentation", label: "Présentation de l'entreprise", hint: "Votre histoire et vos valeurs" },
  { id: "services", label: "Services", hint: "Ce que vous proposez" },
  { id: "realisations", label: "Réalisations", hint: "Vos projets mis en avant" },
  { id: "galerie", label: "Galerie", hint: "Vos photographies" },
  { id: "equipe", label: "Équipe", hint: "Les visages derrière l'activité" },
  { id: "avis", label: "Avis clients", hint: "Retours de vos clients" },
  { id: "tarifs", label: "Tarifs", hint: "Vos formules ou tarifs" },
  { id: "faq", label: "FAQ", hint: "Réponses aux questions fréquentes" },
  { id: "actualites", label: "Actualités", hint: "Nouveautés et articles" },
  { id: "contact", label: "Contact", hint: "Comment vous joindre" },
  { id: "infos", label: "Informations pratiques", hint: "Adresse, horaires, accès" },
];

export const sectionIds: readonly SectionId[] = sectionRegistry.map((s) => s.id);

export function sectionLabel(id: SectionId): string {
  return sectionRegistry.find((s) => s.id === id)?.label ?? id;
}

export interface SiteTypeDef {
  id: SiteType;
  label: string;
  hint: string;
  /** Pages indicatives affichées pour un site multipage. */
  pages: readonly SectionId[];
}

export const siteTypeRegistry: readonly SiteTypeDef[] = [
  { id: "monopage", label: "Site vitrine monopage", hint: "Tout sur une seule page, simple et efficace.", pages: [] },
  { id: "multipage", label: "Site vitrine multipage", hint: "Plusieurs pages pour détailler votre activité.", pages: ["presentation", "services", "realisations", "contact"] },
  { id: "landing", label: "Landing page", hint: "Une page pensée pour un objectif précis.", pages: [] },
  { id: "refonte", label: "Refonte d'un site existant", hint: "Repartir de votre site actuel.", pages: [] },
  { id: "specifique", label: "Projet spécifique à définir", hint: "Un besoin particulier, à préciser ensemble.", pages: [] },
];
