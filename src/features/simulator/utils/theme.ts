import type { CSSProperties } from "react";
import { getDirection } from "../config/directions";
import { getFontPair } from "../config/fonts";
import type { BrandIdentity, DirectionId } from "../types";
import { contrastRatio, ensureContrast, inkOn, mix } from "./color";

export interface PreviewTheme {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  primary: string;
  /** Couleur de marque lisible comme texte sur le fond de la page. */
  link: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  heroBg: string;
  heroInk: string;
  heroMuted: string;
  /** Couleur de marque lisible sur le fond du hero. */
  heroLink: string;
}

/**
 * Dérive les couleurs de l'aperçu à partir de l'identité choisie. Les
 * couleurs de texte sont toujours calculées pour rester lisibles, quelle que
 * soit la palette : un choix de couleur ne peut pas rendre l'aperçu illisible.
 */
export function deriveTheme(direction: DirectionId, brand: Pick<BrandIdentity, "primary" | "secondary" | "accent">): PreviewTheme {
  const { primary, secondary, accent } = brand;
  const dark = getDirection(direction).mode === "dark";

  const bg = dark ? mix(secondary, "#000000", 0.5) : mix(secondary, "#ffffff", 0.55);
  const surface = dark ? mix(bg, "#ffffff", 0.07) : mix(bg, "#ffffff", 0.65);
  const ink = ensureContrast(dark ? "#f4f3ee" : mix("#101010", primary, 0.1), bg, 7);
  const muted = ensureContrast(mix(ink, bg, dark ? 0.35 : 0.42), bg, 4.6);
  const line = mix(bg, ink, dark ? 0.22 : 0.16);

  let heroBg = bg;
  if (direction === "impact") heroBg = primary;
  if (direction === "corporate") heroBg = mix(primary, "#000000", 0.12);
  if (direction === "naturel") heroBg = mix(secondary, "#ffffff", 0.2);
  const heroInk = direction === "signature" ? ink : inkOn(heroBg);

  return {
    bg,
    surface,
    ink,
    muted,
    line,
    primary,
    link: ensureContrast(primary, bg, 4.5),
    onPrimary: inkOn(primary),
    accent,
    onAccent: inkOn(accent),
    heroBg,
    heroInk,
    heroMuted: ensureContrast(mix(heroInk, heroBg, 0.3), heroBg, 4.6),
    heroLink: ensureContrast(primary, heroBg, 4.5),
  };
}

/** Variables CSS appliquées à la racine de l'aperçu (isolées du site du studio). */
export function themeStyle(direction: DirectionId, brand: BrandIdentity): CSSProperties {
  const t = deriveTheme(direction, brand);
  const f = getFontPair(brand.fontPair);
  return {
    "--sp-bg": t.bg,
    "--sp-surface": t.surface,
    "--sp-ink": t.ink,
    "--sp-muted": t.muted,
    "--sp-line": t.line,
    "--sp-primary": t.primary,
    "--sp-link": t.link,
    "--sp-on-primary": t.onPrimary,
    "--sp-accent": t.accent,
    "--sp-on-accent": t.onAccent,
    "--sp-hero-bg": t.heroBg,
    "--sp-hero-ink": t.heroInk,
    "--sp-hero-muted": t.heroMuted,
    "--sp-hero-link": t.heroLink,
    "--sp-font-title": f.title,
    "--sp-font-text": f.text,
    "--sp-title-weight": f.titleWeight,
    "--sp-title-case": f.titleCase,
    "--sp-title-tracking": f.titleTracking,
  } as CSSProperties;
}

export interface ContrastReport {
  pair: string;
  ratio: number;
  needed: number;
  ok: boolean;
  /** Alternative accessible proche de la couleur choisie. */
  suggestion: string | null;
  field: "primary" | "accent";
}

/** Contrôles affichés à l'étape 3 : couleurs choisies contre les fonds réels de l'aperçu. */
export function contrastReports(direction: DirectionId, brand: BrandIdentity): ContrastReport[] {
  const t = deriveTheme(direction, brand);
  const checks: { field: "primary" | "accent"; pair: string; fg: string; bg: string; needed: number }[] = [
    { field: "primary", pair: "Couleur principale sur le fond du site", fg: brand.primary, bg: t.bg, needed: 4.5 },
    // Aplat qui porte son propre texte : le contrôle porte sur ce texte (jamais sur le fond de la page).
    getDirection(direction).accentRole === "fill"
      ? { field: "accent", pair: "Texte posé sur la couleur d'accentuation", fg: t.onAccent, bg: brand.accent, needed: 4.5 }
      : { field: "accent", pair: "Couleur d'accentuation sur le fond du site", fg: brand.accent, bg: t.bg, needed: 3 },
  ];
  return checks.map((c) => {
    const ratio = Math.round(contrastRatio(c.fg, c.bg) * 100) / 100;
    const ok = ratio >= c.needed;
    return { pair: c.pair, ratio, needed: c.needed, ok, field: c.field, suggestion: ok ? null : ensureContrast(c.fg, c.bg, c.needed) };
  });
}

