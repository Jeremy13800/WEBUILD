/** Utilitaires de couleur : validation, mélange, contraste WCAG. */

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: string): boolean {
  return HEX.test(value);
}

/** Accepte `#abc`, `abc`, `#aabbcc` ; renvoie `#aabbcc` en minuscules, ou `null`. */
export function normalizeHex(input: string): string | null {
  let v = input.trim().toLowerCase();
  if (!v.startsWith("#")) v = `#${v}`;
  if (/^#[0-9a-f]{3}$/.test(v)) v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return HEX.test(v) ? v : null;
}

export type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** `t` = part de `b` dans le mélange (0 → a, 1 → b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Texte lisible sur `bg` : une encre douce si elle atteint 4,5:1, sinon noir ou
 * blanc purs (le meilleur des deux dépasse toujours 4,58:1).
 */
export function inkOn(bg: string, dark = "#121212", light = "#ffffff"): string {
  const soft = contrastRatio(dark, bg) >= contrastRatio(light, bg) ? dark : light;
  if (contrastRatio(soft, bg) >= 4.5) return soft;
  return contrastRatio("#000000", bg) >= contrastRatio("#ffffff", bg) ? "#000000" : "#ffffff";
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb([h, s, l]: [number, number, number]): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/**
 * Variante de `color` (même teinte) offrant au moins `target`:1 sur `bg`, en
 * s'éloignant le moins possible de la couleur d'origine, dans le sens (plus
 * clair ou plus sombre) qui y parvient. Renvoie la couleur d'origine si elle
 * convient déjà ; à défaut de solution, le meilleur de noir et blanc.
 */
export function ensureContrast(color: string, bg: string, target = 4.5): string {
  if (contrastRatio(color, bg) >= target) return color;
  const [h, s, l] = rgbToHsl(hexToRgb(color));
  const prefer = luminance(bg) > 0.4 ? -1 : 1;
  for (let i = 1; i <= 100; i++) {
    for (const dir of [prefer, -prefer]) {
      const nl = l + dir * i * 0.01;
      if (nl < 0 || nl > 1) continue;
      const candidate = rgbToHex(hslToRgb([h, s, nl]));
      if (contrastRatio(candidate, bg) >= target) return candidate;
    }
  }
  return contrastRatio("#000000", bg) >= contrastRatio("#ffffff", bg) ? "#000000" : "#ffffff";
}
