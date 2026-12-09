import type { FeatureId } from "../types";

export type FeatureCategory = "communication" | "conversion" | "contenu" | "avance";

export interface FeatureDef {
  id: FeatureId;
  label: string;
  category: FeatureCategory;
  /** Nécessite une étude personnalisée : jamais présenté comme inclus. */
  advanced?: boolean;
}

export const featureCategories: readonly { id: FeatureCategory; label: string }[] = [
  { id: "communication", label: "Communication" },
  { id: "conversion", label: "Conversion" },
  { id: "contenu", label: "Contenu" },
  { id: "avance", label: "Besoins avancés" },
];

export const featureRegistry: readonly FeatureDef[] = [
  { id: "formulaire", label: "Formulaire de contact", category: "communication" },
  { id: "appel", label: "Bouton d'appel téléphonique", category: "communication" },
  { id: "whatsapp", label: "Contact WhatsApp", category: "communication" },
  { id: "reseaux", label: "Liens vers les réseaux sociaux", category: "communication" },
  { id: "carte", label: "Carte de localisation", category: "communication" },
  { id: "devis", label: "Demande de devis", category: "conversion" },
  { id: "rendez-vous", label: "Prise de rendez-vous", category: "conversion" },
  { id: "reservation", label: "Réservation en ligne", category: "conversion" },
  { id: "cta", label: "Appels à l'action personnalisés", category: "conversion" },
  { id: "galerie-photo", label: "Galerie photographique", category: "contenu" },
  { id: "portfolio", label: "Portfolio", category: "contenu" },
  { id: "blog", label: "Blog ou actualités", category: "contenu" },
  { id: "videos", label: "Intégration de vidéos", category: "contenu" },
  { id: "faq-interactive", label: "FAQ interactive", category: "contenu" },
  { id: "multilingue", label: "Site multilingue", category: "avance", advanced: true },
  { id: "admin", label: "Espace administrateur", category: "avance", advanced: true },
  { id: "catalogue", label: "Catalogue de produits", category: "avance", advanced: true },
  { id: "vente", label: "Vente en ligne", category: "avance", advanced: true },
  { id: "outil-metier", label: "Intégration d'un outil métier", category: "avance", advanced: true },
  { id: "autre-fonction", label: "Autre fonctionnalité", category: "avance", advanced: true },
];

export const featureIds: readonly FeatureId[] = featureRegistry.map((f) => f.id);

export function featureLabel(id: FeatureId): string {
  return featureRegistry.find((f) => f.id === id)?.label ?? id;
}

export function isAdvancedFeature(id: FeatureId): boolean {
  return featureRegistry.find((f) => f.id === id)?.advanced === true;
}
