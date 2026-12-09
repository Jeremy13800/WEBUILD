import type { ReactNode } from "react";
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

export function Actions({ config, r, has }: PreviewProps) {
  const secondary = has("rendez-vous") ? "Prendre rendez-vous" : has("reservation") ? "Réserver" : has("appel") ? "Appeler" : "En savoir plus";
  return (
    <div className={s.actions}>
      <Btn>{r.ctaLabel}</Btn>
      <Btn kind="ghost">{config.structure.type === "landing" ? "Voir les détails" : secondary}</Btn>
    </div>
  );
}
