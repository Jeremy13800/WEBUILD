import { exampleContent, getIndustry } from "../config/industries";
import { sectionLabel } from "../config/sections";
import type { SectionId, ServiceItem, SimulatorConfiguration } from "../types";

export interface ResolvedContent {
  name: string;
  tagline: string;
  headline: string;
  subheadline: string;
  about: string;
  services: ServiceItem[];
  ctaLabel: string;
  city: string;
  industryLabel: string;
  /** Champs qui affichent un texte d'exemple (non renseigné par le visiteur). */
  examples: { name: boolean; headline: boolean; subheadline: boolean; about: boolean; services: boolean; ctaLabel: boolean };
}

/** Contenus effectivement affichés : saisie du visiteur, sinon exemples du secteur. */
export function resolveContent(config: SimulatorConfiguration): ResolvedContent {
  const { business, content } = config;
  const ex = exampleContent(business);
  const customServices = content.services.filter((s) => s.title.trim());
  const description = business.description.trim();
  const industryLabel = business.industry === "autre" ? business.customIndustry.trim() || "Votre activité" : getIndustry(business.industry).label;
  return {
    name: business.name.trim() || "Votre entreprise",
    tagline: business.tagline.trim(),
    headline: content.headline.trim() || ex.headline,
    subheadline: content.subheadline.trim() || ex.subheadline,
    about: content.about.trim() || description || ex.about,
    services: customServices.length > 0 ? customServices : ex.services,
    ctaLabel: content.ctaLabel.trim() || ex.ctaLabel,
    city: business.city.trim(),
    industryLabel,
    examples: {
      name: !business.name.trim(),
      headline: !content.headline.trim(),
      subheadline: !content.subheadline.trim(),
      about: !content.about.trim() && !description,
      services: customServices.length === 0,
      ctaLabel: !content.ctaLabel.trim(),
    },
  };
}

/** Libellé d'une section, adapté au secteur (« La carte », « Portfolio »…). */
export function labelFor(config: SimulatorConfiguration, id: SectionId): string {
  return getIndustry(config.business.industry).labels[id] ?? sectionLabel(id);
}

export function exampleCount(r: ResolvedContent): number {
  return Object.values(r.examples).filter(Boolean).length;
}
