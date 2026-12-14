import { getDirection } from "../config/directions";
import { featureLabel, isAdvancedFeature } from "../config/features";
import { getFontPair } from "../config/fonts";
import { getIndustry } from "../config/industries";
import { sectionLabel, siteTypeRegistry } from "../config/sections";
import type { QuoteRequest } from "../types";
import { resolveContent } from "./resolve";

const line = (label: string, value: string) => (value ? `${label} : ${value}` : "");
const section = (title: string, lines: string[]) => {
  const kept = lines.filter(Boolean);
  return kept.length ? [`── ${title.toUpperCase()} ──`, ...kept, ""] : [];
};

/** Objet : une seule ligne, sans caractère de contrôle. */
export function quoteEmailSubject(q: Pick<QuoteRequest, "contact" | "configuration">): string {
  const who = q.configuration.business.name || q.contact.company || q.contact.name;
  return `Simulateur — demande de devis — ${who}`.replace(/[\r\n]+/g, " ").slice(0, 160);
}

/** Sections décrivant une configuration du simulateur (e-mail de devis et formulaire de contact). */
export function configurationEmailLines(c: QuoteRequest["configuration"], media: QuoteRequest["media"]): string[] {
  const r = resolveContent(c);
  const industry = c.business.industry === "autre" ? `Autre — ${c.business.customIndustry}` : getIndustry(c.business.industry).label;
  const direction = getDirection(c.direction);
  const standard = c.features.filter((f) => !isAdvancedFeature(f));
  const advanced = c.features.filter(isAdvancedFeature);

  return [
    ...section("Entreprise", [
      line("Nom", c.business.name),
      line("Secteur", industry),
      line("Slogan", c.business.tagline),
      line("Ville / zone", c.business.city),
      line("Description", c.business.description),
    ]),
    ...section("Direction artistique", [
      `${direction.number} ${direction.name}`,
      `Couleurs : principale ${c.brand.primary}, secondaire ${c.brand.secondary}, accent ${c.brand.accent}${c.brand.paletteId ? ` (palette ${c.brand.paletteId})` : " (personnalisées)"}`,
      line("Typographie", getFontPair(c.brand.fontPair).label),
    ]),
    ...section("Contenus", [
      line("Titre principal", c.content.headline || `(exemple) ${r.headline}`),
      line("Sous-titre", c.content.subheadline),
      line("Présentation", c.content.about),
      line("Bouton d'action", c.content.ctaLabel),
      ...c.content.services.filter((s) => s.title).map((s, i) => `Service ${i + 1} : ${s.title}${s.text ? ` — ${s.text}` : ""}`),
    ]),
    ...section("Structure", [
      line("Type de site", siteTypeRegistry.find((t) => t.id === c.structure.type)?.label ?? c.structure.type),
      line("Sections (dans l'ordre)", c.structure.sections.map(sectionLabel).join(" → ")),
    ]),
    ...section("Fonctionnalités", [
      line("Souhaitées", standard.map(featureLabel).join(", ")),
      line("Besoins avancés (étude personnalisée)", advanced.map(featureLabel).join(", ")),
      line("Précisions", c.advancedNote),
    ]),
    ...section("Médias utilisés dans la simulation (non joints)", [
      `Logo : ${media.logo ? "oui" : "non"}`,
      `Photographie principale : ${media.hero ? "oui" : "non"}`,
      `Photographies complémentaires : ${media.extras}`,
    ]),
  ];
}

/** Corps en texte brut (jamais de HTML), organisé par catégories pour une lecture immédiate. */
export function quoteEmailBody(q: QuoteRequest): string {
  const { contact, configuration: c, media } = q;
  return [
    "Demande de devis envoyée depuis le simulateur de site internet.",
    "",
    ...section("Contact", [
      line("Nom", contact.name),
      line("E-mail", contact.email),
      line("Téléphone", contact.phone),
      line("Entreprise", contact.company),
      line("Site actuel", contact.currentSite),
      line("Budget indicatif", contact.budget),
      line("Délai souhaité", contact.timeline),
    ]),
    ...configurationEmailLines(c, media),
    ...section("Informations complémentaires", [contact.message]),
    `Schéma de configuration : v${c.version}`,
  ]
    .join("\n")
    .trim();
}
