import type { ReactNode } from "react";
import { secondaryCta } from "../config/ctas";
import type { DemoPhoto } from "../config/demo-photos";
import type { FeatureId, MediaState, SimulatorConfiguration } from "../types";
import type { ResolvedContent } from "../utils/resolve";
import s from "./preview.module.css";

export interface PreviewProps {
  config: SimulatorConfiguration;
  media: MediaState;
  r: ResolvedContent;
  has: (feature: FeatureId) => boolean;
  /** Visuel sectoriel de repli (aucune photographie personnelle). */
  demo: DemoPhoto | null;
  /** Variante légère du visuel (mises en page étroites). */
  small: boolean;
  /** Édition du configurateur (voir `SitePreviewProps.studio`). */
  studio: boolean;
}

/** Bouton de l'aperçu : purement visuel, il ne déclenche jamais d'action. */
export function Btn({ children, kind = "primary" }: { children: ReactNode; kind?: "primary" | "ghost" }) {
  return (
    <span className={s.btn} data-kind={kind}>
      {children}
    </span>
  );
}

export function Eyebrow({ r, extra }: { r: ResolvedContent; extra?: string }) {
  return (
    <p className={s.eyebrow}>
      {extra ? `${extra} · ` : ""}
      {r.industryLabel}
      {r.city ? ` — ${r.city}` : ""}
    </p>
  );
}

export function Actions(p: PreviewProps) {
  if (p.studio) return <StudioActions {...p} />;
  return <LegacyActions {...p} />;
}

/** Configurateur : bouton secondaire complémentaire, jamais redondant, vers une section affichée. */
function StudioActions({ config, r }: PreviewProps) {
  const secondary = secondaryCta(config, r.ctaLabel);
  return (
    <div className={s.actions}>
      <Btn>{r.ctaLabel}</Btn>
      {secondary && <Btn kind="ghost">{secondary.label}</Btn>}
    </div>
  );
}

/** Rendu historique (démonstration de l'introduction), inchangé. */
function LegacyActions({ config, r, has }: PreviewProps) {
  const secondary = has("rendez-vous") ? "Prendre rendez-vous" : has("reservation") ? "Réserver" : has("appel") ? "Appeler" : "En savoir plus";
  return (
    <div className={s.actions}>
      <Btn>{r.ctaLabel}</Btn>
      <Btn kind="ghost">{config.structure.type === "landing" ? "Voir les détails" : secondary}</Btn>
    </div>
  );
}

/**
 * Facteur de réduction d'un titre de hero dont un mot est très long (« accompagnement ») :
 * le mot tient sur une ligne au lieu d'être coupé. 1 = taille normale ; seule l'édition studio l'applique.
 */
export function titleFit(text: string, studio: boolean): number {
  if (!studio) return 1;
  const longest = Math.max(0, ...text.split(/[\s'’-]+/).map((w) => w.length));
  // Proportionnel à la longueur du mot : 10 lettres et moins, taille normale ; 14 lettres ≈ 0,73.
  return longest <= 10 ? 1 : Math.max(0.55, 10.2 / longest);
}

export function fitStyle(text: string, studio: boolean): React.CSSProperties | undefined {
  const fit = titleFit(text, studio);
  return fit < 1 ? ({ "--fit": fit } as React.CSSProperties) : undefined;
}
