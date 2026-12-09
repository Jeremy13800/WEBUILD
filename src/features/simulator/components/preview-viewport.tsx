"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DeviceId, MediaState, SectionId, SimulatorConfiguration } from "../types";
import { SitePreview } from "../preview/site-preview";
import { usePhotoSync } from "../preview/use-photo-sync";
import s from "../simulator.module.css";

export const DEVICES: Record<DeviceId, { label: string; width: number; refHeight: number; pad: number; chrome: number }> = {
  desktop: { label: "Ordinateur", width: 1440, refHeight: 900, pad: 0, chrome: 34 },
  tablet: { label: "Tablette", width: 768, refHeight: 1024, pad: 14, chrome: 0 },
  mobile: { label: "Mobile", width: 390, refHeight: 844, pad: 12, chrome: 0 },
};

/**
 * Cadre d'aperçu : le site est rendu à sa largeur logique (1440 / 768 / 390 px)
 * puis mis à l'échelle pour tenir dans l'espace disponible. Les container
 * queries de l'aperçu lisent la largeur logique : le layout est réellement
 * celui du format choisi. Le défilement est interne au cadre, ce qui conserve
 * la position (au format près) lors d'un changement d'écran.
 */
export function PreviewViewport({
  config,
  media,
  device,
  active = true,
  label,
}: {
  config: SimulatorConfiguration;
  media: MediaState;
  device: DeviceId;
  /** Faux quand le conteneur est masqué (mode mobile « Personnaliser »). */
  active?: boolean;
  label: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const progress = useRef(0);
  const previousSections = useRef<SectionId[]>(config.structure.sections);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = DEVICES[device];
  const availW = Math.max(0, box.w - d.pad * 2);
  const availH = Math.max(0, box.h - d.pad * 2 - d.chrome);
  const fit = Math.min(1, availW / d.width, device === "desktop" ? Infinity : availH / d.refHeight);
  const scale = fit > 0 ? fit : 1;
  const logicalH = device === "desktop" ? availH / scale : Math.min(d.refHeight, availH / scale);

  // Position de défilement conservée (en proportion) entre formats et masquages.
  const onScroll = useCallback(() => {
    const st = stageRef.current;
    if (!st || !active) return;
    const max = st.scrollHeight - st.clientHeight;
    progress.current = max > 0 ? st.scrollTop / max : 0;
  }, [active]);

  useLayoutEffect(() => {
    const st = stageRef.current;
    if (!st || !active || box.w === 0) return;
    const max = st.scrollHeight - st.clientHeight;
    st.scrollTop = max > 0 ? progress.current * max : 0;
  }, [device, active, box.w, box.h]);

  // Une section ajoutée est montrée : le visiteur voit l'effet de son choix.
  const previousIndustry = useRef(config.business.industry);
  useEffect(() => {
    const before = previousSections.current;
    previousSections.current = config.structure.sections;
    // Un changement de secteur remplace les sections suggérées : ce n'est pas un ajout volontaire.
    const industryChanged = previousIndustry.current !== config.business.industry;
    previousIndustry.current = config.business.industry;
    if (industryChanged) return;
    const added = config.structure.sections.find((id) => !before.includes(id));
    const st = stageRef.current;
    if (!added || !st || !active) return;
    const target = st.querySelector<HTMLElement>(`[data-slot="${added}"]`);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    st.scrollTo({ top: Math.max(0, target.offsetTop - 80), behavior: reduce ? "auto" : "smooth" });
  }, [config.structure.sections, config.business.industry, active]);

  // Changement de direction artistique : bref fondu du site (opacité seule, aucune mise en page recalculée).
  const innerRef = useRef<HTMLDivElement>(null);
  const lastDirection = useRef(config.direction);
  useEffect(() => {
    if (lastDirection.current === config.direction) return;
    lastDirection.current = config.direction;
    const el = innerRef.current;
    if (!el || !active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 240, easing: "cubic-bezier(0.2, 0.75, 0.15, 1)" });
  }, [config.direction, active]);

  // Changement de secteur : le nouvel ensemble (textes + photographie) s’affiche quand sa photographie est prête.
  const { shown, pending } = usePhotoSync(config, media);

  const ready = box.w > 0 && box.h > 0;
  return (
    <div ref={hostRef} className={s.viewportHost} data-device={device}>
      {ready && (
        <div
          className={s.deviceFrame}
          data-device={device}
          style={{ width: d.width * scale + d.pad * 2, height: logicalH * scale + d.pad * 2 + d.chrome }}
        >
          {device === "desktop" && (
            <div className={s.browserBar} aria-hidden="true">
              <i />
              <i />
              <i />
              <span>{config.business.name.trim() || "votre-site"}</span>
            </div>
          )}
          {/* Région d'état permanente : l'annonce est fiable pour les lecteurs d'écran. */}
          <p className={s.photoPending} role="status" data-on={pending || undefined}>
            {pending && (
              <>
                <span aria-hidden="true" />
                Chargement du visuel
              </>
            )}
          </p>
          <div className={s.stageClip} style={{ padding: d.pad }}>
            <div
              ref={stageRef}
              className={s.stage}
              role="region"
              aria-label={label}
              // Focalisable pour défiler au clavier ; le contenu lui-même est inerte.
              tabIndex={0}
              onScroll={onScroll}
              style={{ width: d.width, height: logicalH, transform: `scale(${scale})`, transformOrigin: "top left" }}
            >
              <div ref={innerRef} inert>
                <SitePreview config={shown} media={media} studio />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
