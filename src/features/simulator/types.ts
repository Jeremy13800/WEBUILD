/**
 * Modèle de données du simulateur.
 *
 * `SimulatorConfiguration` est la partie textuelle, validée, versionnée et
 * sérialisable : c'est elle (et elle seule) qui peut être sauvegardée ou
 * transmise. Les médias (`MediaState`) ne vivent que dans le navigateur.
 */

export const SCHEMA_VERSION = 1;

export type IndustryId =
  | "artisanat"
  | "commerce"
  | "restauration"
  | "immobilier"
  | "beaute"
  | "sport"
  | "photo"
  | "tourisme"
  | "conseil"
  | "sante"
  | "auto"
  | "associations"
  | "autre";

export type DirectionId = "signature" | "minimal" | "editorial" | "impact" | "naturel" | "corporate";
export type FontPairId = "moderne" | "elegante" | "editoriale" | "geometrique" | "classique" | "expressive";
export type DeviceId = "desktop" | "tablet" | "mobile";

export type SectionId =
  | "accueil"
  | "presentation"
  | "services"
  | "realisations"
  | "galerie"
  | "equipe"
  | "avis"
  | "tarifs"
  | "faq"
  | "actualites"
  | "contact"
  | "infos";

export type FeatureId =
  | "formulaire"
  | "appel"
  | "whatsapp"
  | "reseaux"
  | "carte"
  | "devis"
  | "rendez-vous"
  | "reservation"
  | "cta"
  | "galerie-photo"
  | "portfolio"
  | "blog"
  | "videos"
  | "faq-interactive"
  | "multilingue"
  | "admin"
  | "catalogue"
  | "vente"
  | "outil-metier"
  | "autre-fonction";

export type SiteType = "monopage" | "multipage" | "landing" | "refonte" | "specifique";
export type HeroFocus = "top" | "center" | "bottom";

export interface BusinessProfile {
  name: string;
  industry: IndustryId;
  /** Renseigné seulement pour « Autre activité ». */
  customIndustry: string;
  tagline: string;
  description: string;
  city: string;
}

export interface BrandIdentity {
  primary: string;
  secondary: string;
  accent: string;
  /** Palette prédéfinie appliquée, `null` si les couleurs sont personnalisées. */
  paletteId: string | null;
  fontPair: FontPairId;
}

export interface ServiceItem {
  title: string;
  text: string;
}

/** Une chaîne vide signifie « contenu d'exemple du secteur ». */
export interface WebsiteContent {
  headline: string;
  subheadline: string;
  about: string;
  services: ServiceItem[];
  ctaLabel: string;
}

export interface WebsiteStructure {
  type: SiteType;
  /** Sections activées, dans l'ordre d'affichage. « accueil » est toujours en tête. */
  sections: SectionId[];
}

export interface SimulatorConfiguration {
  version: typeof SCHEMA_VERSION;
  business: BusinessProfile;
  direction: DirectionId;
  brand: BrandIdentity;
  content: WebsiteContent;
  structure: WebsiteStructure;
  features: FeatureId[];
  /** Précisions sur les besoins avancés (étude personnalisée). */
  advancedNote: string;
  /** Cadrage vertical de la photographie principale. */
  heroFocus: HeroFocus;
}

export type MediaKind = "logo" | "hero" | "extra";

/** Média local au navigateur : jamais sérialisé, jamais transmis. */
export interface MediaAsset {
  id: string;
  kind: MediaKind;
  name: string;
  width: number;
  height: number;
  /** Object URL à révoquer dès que le média n'est plus utilisé. */
  url: string;
  /** Luminosité des zones claires de la photographie (0 à 1), mesurée localement à l'import. */
  brightness?: number;
}

export interface MediaState {
  logo: MediaAsset | null;
  hero: MediaAsset | null;
  extras: MediaAsset[];
}

export interface QuoteContact {
  name: string;
  email: string;
  phone: string;
  company: string;
  currentSite: string;
  budget: string;
  timeline: string;
  message: string;
}

/** Corps accepté par `/api/quote-request`. */
export interface QuoteRequest {
  contact: QuoteContact;
  configuration: SimulatorConfiguration;
  /** Nombre de médias utilisés dans la simulation (non joints). */
  media: { logo: boolean; hero: boolean; extras: number };
  elapsedMs: number;
  website?: string;
}
