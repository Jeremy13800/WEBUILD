import type { FeatureId, IndustryId, SectionId, SimulatorConfiguration } from "../types";

/**
 * Appels à l'action secondaires, par secteur.
 *
 * Le bouton principal reste celui du secteur (ou le texte saisi par le visiteur,
 * jamais remplacé). Le bouton secondaire propose une intention COMPLÉMENTAIRE et
 * renvoie toujours vers une section réellement présente sur le site prévisualisé.
 * Candidats par ordre de préférence : le premier valable est retenu.
 */
export interface SecondaryCta {
  label: string;
  /** Section visée : le bouton n'apparaît que si elle est affichée. */
  section: SectionId;
}

const generic: SecondaryCta[] = [
  { label: "Découvrir nos services", section: "services" },
  { label: "En savoir plus", section: "presentation" },
  { label: "Nous contacter", section: "contact" },
];

export const secondaryCtas: Record<IndustryId, readonly SecondaryCta[]> = {
  artisanat: [
    { label: "Découvrir nos services", section: "services" },
    { label: "Voir nos réalisations", section: "realisations" },
    { label: "Nous contacter", section: "contact" },
  ],
  commerce: [
    { label: "Voir les nouveautés", section: "services" },
    { label: "Voir l'espace en images", section: "galerie" },
    { label: "Horaires et accès", section: "infos" },
  ],
  restauration: [
    { label: "Découvrir la carte", section: "services" },
    { label: "Voir l'ambiance", section: "galerie" },
    { label: "Horaires et accès", section: "infos" },
  ],
  immobilier: [
    { label: "Découvrir les biens", section: "realisations" },
    { label: "Découvrir nos services", section: "services" },
    { label: "Rencontrer l'équipe", section: "equipe" },
  ],
  beaute: [
    { label: "Découvrir les soins", section: "services" },
    { label: "Voir les tarifs", section: "tarifs" },
    { label: "Découvrir l'univers", section: "galerie" },
  ],
  sport: [
    { label: "Découvrir les programmes", section: "services" },
    { label: "Voir les tarifs", section: "tarifs" },
    { label: "Rencontrer les coachs", section: "equipe" },
  ],
  photo: [
    { label: "Voir le portfolio", section: "realisations" },
    { label: "Voir les séries", section: "galerie" },
    { label: "Découvrir les prestations", section: "services" },
  ],
  tourisme: [
    { label: "Découvrir les hébergements", section: "realisations" },
    { label: "Découvrir le lieu", section: "galerie" },
    { label: "Accès et informations", section: "infos" },
  ],
  conseil: [
    { label: "Découvrir notre approche", section: "presentation" },
    { label: "Découvrir nos services", section: "services" },
    { label: "Lire nos actualités", section: "actualites" },
  ],
  sante: [
    { label: "Voir les prises en charge", section: "services" },
    { label: "Découvrir le cabinet", section: "presentation" },
    { label: "Accès et horaires", section: "infos" },
  ],
  auto: [
    { label: "Découvrir les véhicules", section: "realisations" },
    { label: "Découvrir l'atelier", section: "services" },
    { label: "Horaires et accès", section: "infos" },
  ],
  associations: [
    { label: "Découvrir nos actions", section: "realisations" },
    { label: "Comment s'engager", section: "services" },
    { label: "Lire les actualités", section: "actualites" },
  ],
  autre: generic,
};

/** Sections réellement affichées, y compris celles qu'ajoutent certaines fonctionnalités. */
export function visibleSections(config: Pick<SimulatorConfiguration, "structure" | "features">): Set<SectionId> {
  const set = new Set<SectionId>(config.structure.sections);
  const add: [FeatureId, SectionId][] = [
    ["galerie-photo", "galerie"],
    ["portfolio", "realisations"],
    ["blog", "actualites"],
  ];
  for (const [feature, section] of add) if (config.features.includes(feature)) set.add(section);
  return set;
}

/** Familles d'intention : deux boutons de la même famille feraient doublon. */
const INTENTS: [string, RegExp][] = [
  ["reserver", /r[ée]serv|disponibilit|cr[ée]neau|s[ée]ance|table/],
  ["rdv", /rendez|\brdv\b/],
  ["devis", /devis|chiffr/],
  ["contact", /contact|parler|discuter|[ée]crire|appeler|joindre|projet/],
  ["carte", /\bcarte\b|\bmenu/],
  ["services", /service|prestation|soin|programme|prise en charge|atelier|expertise/],
  ["realisations", /r[ée]alisation|portfolio|bien|v[ée]hicule|h[ée]bergement|action/],
  ["galerie", /galerie|s[ée]rie|ambiance|images|lieu|univers/],
  ["tarifs", /tarif|prix|formule/],
  ["infos", /horaire|acc[eè]s|information/],
  ["equipe", /[ée]quipe|coach|rencontrer/],
  ["boutique", /boutique|s[ée]lection|produit/],
  ["rejoindre", /rejoindre|engager|adh[ée]r|b[ée]n[ée]vol/],
  ["presentation", /approche|cabinet|d[ée]couvrir l'association|en savoir plus|association/],
  ["actualites", /actualit|article|journal/],
];

export function intentsOf(label: string): Set<string> {
  const l = label.toLowerCase();
  return new Set(INTENTS.filter(([, re]) => re.test(l)).map(([k]) => k));
}

/** Deux libellés poursuivent-ils le même objectif ? */
export function sameIntent(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  if (norm(a) === norm(b)) return true;
  const ia = intentsOf(a);
  for (const k of intentsOf(b)) if (ia.has(k)) return true;
  return false;
}

/**
 * Bouton secondaire du hero : complémentaire du bouton principal `primary`
 * (texte saisi ou exemple du secteur) et pointant vers une section affichée.
 * `null` : un seul bouton est affiché plutôt qu'un doublon.
 */
export function secondaryCta(config: Pick<SimulatorConfiguration, "business" | "structure" | "features">, primary: string): SecondaryCta | null {
  const visible = visibleSections(config);
  const candidates = [...secondaryCtas[config.business.industry], ...generic];
  for (const c of candidates) {
    if (!visible.has(c.section)) continue;
    if (sameIntent(c.label, primary)) continue;
    return c;
  }
  return null;
}
