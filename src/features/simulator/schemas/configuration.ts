import { directionIds, getDirection } from "../config/directions";
import { featureIds } from "../config/features";
import { fontPairIds } from "../config/fonts";
import { getIndustry, industryIds } from "../config/industries";
import { sectionIds } from "../config/sections";
import type {
  FeatureId,
  HeroFocus,
  SectionId,
  SimulatorConfiguration,
  SiteType,
} from "../types";
import { SCHEMA_VERSION } from "../types";
import { isHexColor } from "../utils/color";

/** Longueurs maximales : appliquées à l'interface ET au serveur. */
export const LIMITS = {
  name: 80,
  tagline: 120,
  description: 400,
  city: 80,
  customIndustry: 80,
  headline: 120,
  subheadline: 240,
  about: 600,
  serviceTitle: 60,
  serviceText: 160,
  services: 6,
  ctaLabel: 40,
  advancedNote: 800,
} as const;

const SITE_TYPES: readonly SiteType[] = ["monopage", "multipage", "landing", "refonte", "specifique"];
const HERO_FOCUS: readonly HeroFocus[] = ["top", "center", "bottom"];

export function defaultConfiguration(): SimulatorConfiguration {
  const direction = getDirection("signature");
  const industry = getIndustry("artisanat");
  const palette = direction.palettes[0];
  return {
    version: SCHEMA_VERSION,
    business: { name: "", industry: "artisanat", customIndustry: "", tagline: "", description: "", city: "" },
    direction: direction.id,
    brand: { primary: palette.primary, secondary: palette.secondary, accent: palette.accent, paletteId: palette.id, fontPair: direction.fontPair },
    content: { headline: "", subheadline: "", about: "", services: [], ctaLabel: "" },
    structure: { type: "multipage", sections: [...industry.defaultSections] },
    features: [...industry.suggestedFeatures],
    advancedNote: "",
    heroFocus: "center",
  };
}

/** Caractères de contrôle interdits (les retours à la ligne sont tolérés si `multiline`). */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LINEBREAK = /[\r\n\t]/;

export function cleanText(value: string, max: number, multiline = false): string {
  let v = value.replace(CONTROL, "");
  if (!multiline) v = v.replace(LINEBREAK, " ");
  return v.slice(0, max);
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function onlyKeys(o: Obj, keys: readonly string[], path: string, errors: string[]) {
  for (const k of Object.keys(o)) if (!keys.includes(k)) errors.push(`${path}.${k} : champ inconnu`);
}

function str(o: Obj, key: string, max: number, path: string, errors: string[], multiline = false): string {
  const v = o[key];
  if (typeof v !== "string") {
    errors.push(`${path}.${key} : texte attendu`);
    return "";
  }
  if (v.length > max) errors.push(`${path}.${key} : ${max} caractères maximum`);
  if (CONTROL.test(v) || (!multiline && LINEBREAK.test(v))) errors.push(`${path}.${key} : caractères non autorisés`);
  return v.trim();
}

function oneOf<T extends string>(v: unknown, list: readonly T[], path: string, errors: string[], fallback: T): T {
  if (typeof v === "string" && (list as readonly string[]).includes(v)) return v as T;
  errors.push(`${path} : valeur non reconnue`);
  return fallback;
}

export type ConfigurationResult = { ok: true; value: SimulatorConfiguration } | { ok: false; errors: string[] };

/**
 * Valide une configuration non fiable (sauvegarde locale, corps de requête).
 * Strict : clés inconnues, types, listes de valeurs, longueurs et doublons.
 */
export function validateConfiguration(raw: unknown): ConfigurationResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["configuration : objet attendu"] };
  onlyKeys(raw, ["version", "business", "direction", "brand", "content", "structure", "features", "advancedNote", "heroFocus"], "configuration", errors);
  if (raw.version !== SCHEMA_VERSION) errors.push("version : schéma non pris en charge");

  const d = defaultConfiguration();

  // Activité
  const b = isObj(raw.business) ? raw.business : (errors.push("business : objet attendu"), {} as Obj);
  onlyKeys(b, ["name", "industry", "customIndustry", "tagline", "description", "city"], "business", errors);
  const industry = oneOf(b.industry, industryIds, "business.industry", errors, d.business.industry);
  const business = {
    name: str(b, "name", LIMITS.name, "business", errors),
    industry,
    customIndustry: str(b, "customIndustry", LIMITS.customIndustry, "business", errors),
    tagline: str(b, "tagline", LIMITS.tagline, "business", errors),
    description: str(b, "description", LIMITS.description, "business", errors, true),
    city: str(b, "city", LIMITS.city, "business", errors),
  };

  const direction = oneOf(raw.direction, directionIds, "direction", errors, d.direction);

  // Identité
  const br = isObj(raw.brand) ? raw.brand : (errors.push("brand : objet attendu"), {} as Obj);
  onlyKeys(br, ["primary", "secondary", "accent", "paletteId", "fontPair"], "brand", errors);
  const colors = (["primary", "secondary", "accent"] as const).map((k) => {
    const v = br[k];
    if (typeof v !== "string" || !isHexColor(v)) {
      errors.push(`brand.${k} : couleur hexadécimale attendue (#rrggbb)`);
      return d.brand[k];
    }
    return v.toLowerCase();
  });
  if (br.paletteId !== null && (typeof br.paletteId !== "string" || br.paletteId.length > 40 || !/^[a-z0-9-]+$/.test(br.paletteId))) {
    errors.push("brand.paletteId : valeur invalide");
  }
  const brand = {
    primary: colors[0],
    secondary: colors[1],
    accent: colors[2],
    paletteId: typeof br.paletteId === "string" ? br.paletteId : null,
    fontPair: oneOf(br.fontPair, fontPairIds, "brand.fontPair", errors, d.brand.fontPair),
  };

  // Contenus
  const c = isObj(raw.content) ? raw.content : (errors.push("content : objet attendu"), {} as Obj);
  onlyKeys(c, ["headline", "subheadline", "about", "services", "ctaLabel"], "content", errors);
  const services: { title: string; text: string }[] = [];
  if (!Array.isArray(c.services)) errors.push("content.services : liste attendue");
  else {
    if (c.services.length > LIMITS.services) errors.push(`content.services : ${LIMITS.services} services maximum`);
    c.services.slice(0, LIMITS.services).forEach((s, i) => {
      if (!isObj(s)) return errors.push(`content.services[${i}] : objet attendu`);
      onlyKeys(s, ["title", "text"], `content.services[${i}]`, errors);
      services.push({
        title: str(s, "title", LIMITS.serviceTitle, `content.services[${i}]`, errors),
        text: str(s, "text", LIMITS.serviceText, `content.services[${i}]`, errors),
      });
    });
  }
  const content = {
    headline: str(c, "headline", LIMITS.headline, "content", errors),
    subheadline: str(c, "subheadline", LIMITS.subheadline, "content", errors),
    about: str(c, "about", LIMITS.about, "content", errors, true),
    services,
    ctaLabel: str(c, "ctaLabel", LIMITS.ctaLabel, "content", errors),
  };

  // Structure
  const s = isObj(raw.structure) ? raw.structure : (errors.push("structure : objet attendu"), {} as Obj);
  onlyKeys(s, ["type", "sections"], "structure", errors);
  const sections: SectionId[] = [];
  if (!Array.isArray(s.sections)) errors.push("structure.sections : liste attendue");
  else {
    for (const id of s.sections) {
      if (typeof id !== "string" || !(sectionIds as readonly string[]).includes(id)) errors.push("structure.sections : section inconnue");
      else if (sections.includes(id as SectionId)) errors.push("structure.sections : doublon");
      else sections.push(id as SectionId);
    }
    if (sections[0] !== "accueil") errors.push("structure.sections : « accueil » doit être en première position");
  }
  const structure = { type: oneOf(s.type, SITE_TYPES, "structure.type", errors, d.structure.type), sections };

  // Fonctionnalités
  const features: FeatureId[] = [];
  if (!Array.isArray(raw.features)) errors.push("features : liste attendue");
  else
    for (const id of raw.features) {
      if (typeof id !== "string" || !(featureIds as readonly string[]).includes(id)) errors.push("features : fonctionnalité inconnue");
      else if (features.includes(id as FeatureId)) errors.push("features : doublon");
      else features.push(id as FeatureId);
    }

  const advancedNote = str(raw, "advancedNote", LIMITS.advancedNote, "configuration", errors, true);
  const heroFocus = oneOf(raw.heroFocus, HERO_FOCUS, "heroFocus", errors, "center");

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { version: SCHEMA_VERSION, business, direction, brand, content, structure, features, advancedNote, heroFocus } };
}

export interface BusinessErrors {
  name?: string;
  customIndustry?: string;
}

/** Erreurs bloquantes de l'étape 1. */
export function businessErrors(c: SimulatorConfiguration): BusinessErrors {
  const e: BusinessErrors = {};
  if (c.business.name.trim().length < 2) e.name = "Indiquez le nom de votre entreprise (2 caractères minimum).";
  if (c.business.industry === "autre" && c.business.customIndustry.trim().length < 2) {
    e.customIndustry = "Précisez votre activité.";
  }
  return e;
}
