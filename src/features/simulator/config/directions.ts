import type { DirectionId, FontPairId } from "../types";

export interface PaletteDef {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

export interface DirectionDef {
  id: DirectionId;
  number: string;
  name: string;
  tagline: string;
  /** Les directions sombres dérivent leur fond de la couleur secondaire. */
  mode: "dark" | "light";
  /**
   * Usage de la couleur d'accentuation. « fill » : elle n'est jamais un texte ni un
   * graphique porteur de sens posé sur le fond, mais un aplat qui porte son propre
   * texte (Impact, Naturel) : le contrôle porte alors sur ce texte. « line » : filets,
   * pastilles et boutons posés sur le fond, contraste de 3:1 requis.
   */
  accentRole: "fill" | "line";
  fontPair: FontPairId;
  palettes: readonly PaletteDef[];
}

/**
 * Registre des directions artistiques. Ajouter une direction = une entrée ici,
 * un thème dans `utils/theme.ts` et une composition de hero dans
 * `preview/heroes.tsx`.
 */
export const directionRegistry: readonly DirectionDef[] = [
  {
    id: "signature",
    number: "01",
    name: "Signature",
    tagline: "Sombre, immersive, cinématographique.",
    mode: "dark",
    accentRole: "line",
    fontPair: "moderne",
    palettes: [
      { id: "sig-acide", name: "Acide", primary: "#d4f542", secondary: "#2a2a27", accent: "#f5f4f0" },
      { id: "sig-braise", name: "Braise", primary: "#ff6a3d", secondary: "#2b1d19", accent: "#ffd9c9" },
      { id: "sig-nuit", name: "Nuit", primary: "#7aa8ff", secondary: "#1c2230", accent: "#dbe6ff" },
      { id: "sig-or", name: "Or", primary: "#e0b862", secondary: "#272217", accent: "#fff1cf" },
    ],
  },
  {
    id: "minimal",
    number: "02",
    name: "Minimal",
    tagline: "Claire, épurée, beaucoup d'air.",
    mode: "light",
    accentRole: "line",
    fontPair: "geometrique",
    palettes: [
      { id: "min-encre", name: "Encre", primary: "#1c1c1c", secondary: "#ecebe6", accent: "#6a6a64" },
      { id: "min-ocean", name: "Océan", primary: "#1f4e79", secondary: "#e7edf2", accent: "#5f8fb7" },
      { id: "min-olive", name: "Olive", primary: "#4a5a2c", secondary: "#eceee2", accent: "#86925a" },
      { id: "min-brique", name: "Brique", primary: "#9c3d27", secondary: "#f1e8e3", accent: "#c97459" },
    ],
  },
  {
    id: "editorial",
    number: "03",
    name: "Editorial",
    tagline: "Mise en page de magazine, photographies en vedette.",
    mode: "light",
    accentRole: "line",
    fontPair: "editoriale",
    palettes: [
      { id: "edi-papier", name: "Papier", primary: "#7a1f1f", secondary: "#efe6d8", accent: "#b2813d" },
      { id: "edi-encre", name: "Encre bleue", primary: "#19324f", secondary: "#e9e6df", accent: "#ae823a" },
      { id: "edi-sauge", name: "Sauge", primary: "#34503f", secondary: "#e8eadf", accent: "#b96a46" },
      { id: "edi-noir", name: "Noir et blanc", primary: "#111111", secondary: "#ededeb", accent: "#8a8a85" },
    ],
  },
  {
    id: "impact",
    number: "04",
    name: "Impact",
    tagline: "Couleurs franches, contrastes marqués, énergie.",
    mode: "light",
    accentRole: "fill",
    fontPair: "expressive",
    palettes: [
      { id: "imp-electrique", name: "Électrique", primary: "#2b3cff", secondary: "#f2f0ea", accent: "#ffd400" },
      { id: "imp-corail", name: "Corail", primary: "#d43017", secondary: "#f6efe9", accent: "#1c1c1c" },
      { id: "imp-vert", name: "Vert vif", primary: "#098045", secondary: "#eef3ea", accent: "#f2e94e" },
      { id: "imp-violet", name: "Violet", primary: "#6a2bd9", secondary: "#f1edf8", accent: "#ff8ad8" },
    ],
  },
  {
    id: "naturel",
    number: "05",
    name: "Naturel",
    tagline: "Tons doux, formes organiques, chaleur.",
    mode: "light",
    accentRole: "fill",
    fontPair: "elegante",
    palettes: [
      { id: "nat-argile", name: "Argile", primary: "#a4553a", secondary: "#f1e4d6", accent: "#d9a77f" },
      { id: "nat-foret", name: "Forêt", primary: "#3f6045", secondary: "#e5eadb", accent: "#c8a65a" },
      { id: "nat-lin", name: "Lin", primary: "#6d5a45", secondary: "#efe8dc", accent: "#b4a07c" },
      { id: "nat-mer", name: "Mer calme", primary: "#2f6670", secondary: "#e3ecea", accent: "#e0a98e" },
    ],
  },
  {
    id: "corporate",
    number: "06",
    name: "Corporate",
    tagline: "Structuré, clair, rassurant.",
    mode: "light",
    accentRole: "line",
    fontPair: "moderne",
    palettes: [
      { id: "cor-marine", name: "Marine", primary: "#143a6b", secondary: "#e6ecf3", accent: "#2e8fd0" },
      { id: "cor-ardoise", name: "Ardoise", primary: "#2c3e50", secondary: "#e8ebee", accent: "#1d9a74" },
      { id: "cor-bordeaux", name: "Bordeaux", primary: "#6b1f35", secondary: "#f0e8ea", accent: "#b4823a" },
      { id: "cor-teal", name: "Teal", primary: "#0f5c63", secondary: "#e3eeee", accent: "#cb781e" },
    ],
  },
];

export const directionIds: readonly DirectionId[] = directionRegistry.map((d) => d.id);

export function getDirection(id: DirectionId): DirectionDef {
  return directionRegistry.find((d) => d.id === id) ?? directionRegistry[0];
}

/** Description très courte d'une direction (cartes de l'étape 2, récapitulatif). */
export const directionShort: Record<DirectionId, string> = {
  signature: "Immersif et affirmé",
  minimal: "Épuré et intemporel",
  editorial: "Expressif et sophistiqué",
  impact: "Dynamique et audacieux",
  naturel: "Chaleureux et authentique",
  corporate: "Structuré et professionnel",
};
