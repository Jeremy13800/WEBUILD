import type { FontPairId } from "../types";

/**
 * Combinaisons typographiques de l'aperçu. Les variables `--sim-font-*` sont
 * posées par `app/simulateur/layout.tsx` (polices auto-hébergées par Next.js,
 * chargées uniquement sur cette route) ; Funnel provient du site.
 */
export interface FontPairDef {
  id: FontPairId;
  label: string;
  hint: string;
  title: string;
  text: string;
  /** Graisse et casse des titres. */
  titleWeight: number;
  titleCase: "none" | "uppercase";
  titleTracking: string;
}

const FUNNEL_TITLE = "var(--font-funnel-display), ui-sans-serif, system-ui, sans-serif";
const FUNNEL_TEXT = "var(--font-funnel-sans), ui-sans-serif, system-ui, sans-serif";
const SERIF = "var(--sim-font-serif), Georgia, 'Times New Roman', serif";
const GROTESK = "var(--sim-font-grotesk), ui-sans-serif, system-ui, sans-serif";
const CLASSIC = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif";

export const fontPairRegistry: readonly FontPairDef[] = [
  { id: "moderne", label: "Moderne", hint: "Nette et contemporaine", title: FUNNEL_TITLE, text: FUNNEL_TEXT, titleWeight: 560, titleCase: "none", titleTracking: "-0.035em" },
  { id: "elegante", label: "Élégante", hint: "Serif raffinée, texte lisible", title: SERIF, text: FUNNEL_TEXT, titleWeight: 420, titleCase: "none", titleTracking: "-0.02em" },
  { id: "editoriale", label: "Éditoriale", hint: "Souffle de magazine", title: SERIF, text: SERIF, titleWeight: 600, titleCase: "none", titleTracking: "-0.03em" },
  { id: "geometrique", label: "Géométrique", hint: "Formes franches et précises", title: GROTESK, text: GROTESK, titleWeight: 600, titleCase: "none", titleTracking: "-0.03em" },
  { id: "classique", label: "Classique", hint: "Intemporelle et posée", title: CLASSIC, text: FUNNEL_TEXT, titleWeight: 600, titleCase: "none", titleTracking: "-0.01em" },
  { id: "expressive", label: "Expressive", hint: "Affirmée, en capitales", title: FUNNEL_TITLE, text: GROTESK, titleWeight: 800, titleCase: "uppercase", titleTracking: "-0.02em" },
];

export const fontPairIds: readonly FontPairId[] = fontPairRegistry.map((f) => f.id);

export function getFontPair(id: FontPairId): FontPairDef {
  return fontPairRegistry.find((f) => f.id === id) ?? fontPairRegistry[0];
}
