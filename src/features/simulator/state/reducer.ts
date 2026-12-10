import { getDirection } from "../config/directions";
import { getIndustry } from "../config/industries";
import { sectionRegistry } from "../config/sections";
import { defaultConfiguration } from "../schemas/configuration";
import type {
  BrandIdentity,
  BusinessProfile,
  DeviceId,
  DirectionId,
  FeatureId,
  HeroFocus,
  IndustryId,
  MediaAsset,
  MediaState,
  SectionId,
  ServiceItem,
  SimulatorConfiguration,
  SiteType,
  WebsiteContent,
} from "../types";

export const STEP_COUNT = 7;

export interface SimulatorState {
  config: SimulatorConfiguration;
  media: MediaState;
  /** 0-indexé. */
  step: number;
  /** Étapes déjà visitées (la navigation vers elles reste libre). */
  visited: number[];
  device: DeviceId;
}

export type SimulatorAction =
  | { type: "business"; patch: Partial<BusinessProfile> }
  | { type: "industry"; industry: IndustryId }
  | { type: "direction"; direction: DirectionId }
  | { type: "brand"; patch: Partial<BrandIdentity> }
  | { type: "palette"; id: string }
  | { type: "resetPalette" }
  | { type: "content"; patch: Partial<Omit<WebsiteContent, "services">> }
  | { type: "services"; services: ServiceItem[] }
  | { type: "siteType"; siteType: SiteType }
  | { type: "toggleSection"; id: SectionId }
  | { type: "moveSection"; id: SectionId; delta: -1 | 1 }
  | { type: "toggleFeature"; id: FeatureId }
  | { type: "advancedNote"; value: string }
  | { type: "heroFocus"; value: HeroFocus }
  | { type: "setLogo"; asset: MediaAsset | null }
  | { type: "setHero"; asset: MediaAsset | null }
  | { type: "addExtra"; asset: MediaAsset }
  | { type: "removeExtra"; id: string }
  | { type: "replaceExtra"; id: string; asset: MediaAsset }
  | { type: "step"; step: number }
  | { type: "device"; device: DeviceId }
  | { type: "restore"; config: SimulatorConfiguration }
  | { type: "reset" };

export const emptyMedia = (): MediaState => ({ logo: null, hero: null, extras: [] });

export function initialState(config: SimulatorConfiguration = defaultConfiguration()): SimulatorState {
  return { config, media: emptyMedia(), step: 0, visited: [0], device: "desktop" };
}

const clamp = (n: number) => Math.max(0, Math.min(STEP_COUNT - 1, n));

/** Applique la palette par défaut de la direction, en conservant les choix déjà faits ailleurs. */
function withDirection(config: SimulatorConfiguration, direction: DirectionId): SimulatorConfiguration {
  const def = getDirection(direction);
  const customPalette = config.brand.paletteId === null;
  const previous = getDirection(config.direction);
  const typographyUntouched = config.brand.fontPair === previous.fontPair;
  const palette = def.palettes[0];
  return {
    ...config,
    direction,
    brand: {
      ...config.brand,
      // Une palette personnalisée est conservée ; une palette prédéfinie suit la direction.
      ...(customPalette ? {} : { primary: palette.primary, secondary: palette.secondary, accent: palette.accent, paletteId: palette.id }),
      fontPair: typographyUntouched ? def.fontPair : config.brand.fontPair,
    },
  };
}

/** Garde « accueil » en tête, sans doublon. */
export function normalizeSections(sections: SectionId[]): SectionId[] {
  const rest = sections.filter((s, i) => s !== "accueil" && sections.indexOf(s) === i);
  return ["accueil", ...rest];
}

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Une section ajoutée se place avant « Contact » quand celui-ci ferme la page. */
function addSection(sections: SectionId[], id: SectionId): SectionId[] {
  return sections.at(-1) === "contact" && id !== "contact" ? [...sections.slice(0, -1), id, "contact"] : [...sections, id];
}

export function reducer(state: SimulatorState, action: SimulatorAction): SimulatorState {
  const c = state.config;
  const set = (config: SimulatorConfiguration): SimulatorState => ({ ...state, config });

  switch (action.type) {
    case "business":
      return set({ ...c, business: { ...c.business, ...action.patch } });
    case "industry": {
      // Changer de secteur adapte les sections et fonctionnalités restées celles proposées d'office ;
      // celles que le visiteur a choisies et ses textes ne sont jamais remplacés.
      const profile = getIndustry(action.industry);
      const previous = getIndustry(c.business.industry);
      return set({
        ...c,
        business: { ...c.business, industry: action.industry },
        structure: sameList(c.structure.sections, previous.defaultSections)
          ? { ...c.structure, sections: normalizeSections([...profile.defaultSections]) }
          : c.structure,
        features: sameList(c.features, previous.suggestedFeatures) ? [...profile.suggestedFeatures] : c.features,
      });
    }
    case "direction":
      return set(withDirection(c, action.direction));
    case "brand":
      return set({ ...c, brand: { ...c.brand, ...action.patch, paletteId: "paletteId" in action.patch ? (action.patch.paletteId ?? null) : null } });
    case "palette": {
      const p = getDirection(c.direction).palettes.find((x) => x.id === action.id);
      if (!p) return state;
      return set({ ...c, brand: { ...c.brand, primary: p.primary, secondary: p.secondary, accent: p.accent, paletteId: p.id } });
    }
    case "resetPalette": {
      const p = getDirection(c.direction).palettes[0];
      return set({ ...c, brand: { ...c.brand, primary: p.primary, secondary: p.secondary, accent: p.accent, paletteId: p.id } });
    }
    case "content":
      return set({ ...c, content: { ...c.content, ...action.patch } });
    case "services":
      return set({ ...c, content: { ...c.content, services: action.services.slice(0, 6) } });
    case "siteType":
      return set({ ...c, structure: { ...c.structure, type: action.siteType } });
    case "toggleSection": {
      const def = sectionRegistry.find((s) => s.id === action.id);
      if (!def || def.locked) return state;
      const has = c.structure.sections.includes(action.id);
      const sections = has ? c.structure.sections.filter((s) => s !== action.id) : addSection(c.structure.sections, action.id);
      return set({ ...c, structure: { ...c.structure, sections: normalizeSections(sections) } });
    }
    case "moveSection": {
      const list = [...c.structure.sections];
      const i = list.indexOf(action.id);
      const j = i + action.delta;
      // « accueil » reste en tête : aucune section ne peut le dépasser.
      if (i <= 0 || j < 1 || j >= list.length) return state;
      [list[i], list[j]] = [list[j], list[i]];
      return set({ ...c, structure: { ...c.structure, sections: list } });
    }
    case "toggleFeature": {
      const has = c.features.includes(action.id);
      return set({ ...c, features: has ? c.features.filter((f) => f !== action.id) : [...c.features, action.id] });
    }
    case "advancedNote":
      return set({ ...c, advancedNote: action.value });
    case "heroFocus":
      return set({ ...c, heroFocus: action.value });
    case "setLogo":
      return { ...state, media: { ...state.media, logo: action.asset } };
    case "setHero":
      return { ...state, media: { ...state.media, hero: action.asset } };
    case "addExtra":
      if (state.media.extras.length >= 6) return state;
      return { ...state, media: { ...state.media, extras: [...state.media.extras, action.asset] } };
    case "removeExtra":
      return { ...state, media: { ...state.media, extras: state.media.extras.filter((m) => m.id !== action.id) } };
    case "replaceExtra":
      return { ...state, media: { ...state.media, extras: state.media.extras.map((m) => (m.id === action.id ? action.asset : m)) } };
    case "step": {
      const step = clamp(action.step);
      return { ...state, step, visited: state.visited.includes(step) ? state.visited : [...state.visited, step] };
    }
    case "device":
      return { ...state, device: action.device };
    case "restore":
      return { ...state, config: action.config };
    case "reset":
      return initialState();
  }
}

/** Médias à libérer lors d'un remplacement/une réinitialisation. */
export function allAssets(media: MediaState): MediaAsset[] {
  return [media.logo, media.hero, ...media.extras].filter((m): m is MediaAsset => m !== null);
}
