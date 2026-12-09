"use client";

import { useEffect, useState } from "react";
import { demoPhotoFor } from "../config/demo-photos";
import type { MediaState, SimulatorConfiguration } from "../types";

/** Délai de secours : au-delà, le nouveau secteur s'affiche même si sa photographie n'est pas prête. */
export const PHOTO_SYNC_TIMEOUT_MS = 4000;

// États partagés pour la session : une photographie prête (ou en échec) ne fait plus jamais attendre.
const ready = new Set<string>();
const settled = new Set<string>();

/** Photographie sectorielle que l'aperçu doit afficher (aucune si une photographie personnelle est importée). */
function heroUrl(config: SimulatorConfiguration, media: MediaState): string | null {
  if (media.hero) return null;
  return demoPhotoFor(config.business.industry)?.src ?? null;
}

/**
 * Synchronise le changement de secteur avec sa photographie.
 *
 * Tant que la photographie du nouveau secteur n'est pas téléchargée et décodée,
 * l'aperçu garde la composition du secteur précédent (secteur, sections et
 * fonctionnalités suggérées) ; tout le reste — textes, direction, palette,
 * médias personnels — reste immédiatement à jour. Aucun préchargement massif :
 * seule la photographie demandée est chargée. Le panneau de configuration n'est
 * jamais bloqué. Délai de secours, puis repli géométrique en cas d'échec.
 */
export function usePhotoSync(config: SimulatorConfiguration, media: MediaState): { shown: SimulatorConfiguration; pending: boolean } {
  const url = heroUrl(config, media);
  const [, setTick] = useState(0);
  const waiting = url !== null && !ready.has(url) && !settled.has(url);
  const [stable, setStable] = useState(config);
  // Mémorise la dernière configuration entièrement affichable (mise à jour pendant le rendu, motif recommandé par React).
  if (!waiting && stable !== config) setStable(config);

  useEffect(() => {
    if (!url || !waiting) return;
    let done = false;
    const img = new Image();
    img.decoding = "async";
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      if (ok) ready.add(url);
      settled.add(url);
      setTick((t) => t + 1);
    };
    img.onload = () => {
      img.decode().then(
        () => finish(true),
        () => finish(true),
      );
    };
    img.onerror = () => finish(false);
    img.src = url;
    const timer = window.setTimeout(() => finish(false), PHOTO_SYNC_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      // Le téléchargement en cours se poursuit dans le cache du navigateur : un retour sur ce secteur sera immédiat.
      if (!done) {
        done = true;
      }
    };
  }, [url, waiting]);

  if (!waiting) return { shown: config, pending: false };
  // Composition du secteur précédent, contenus du visiteur à jour.
  const shown: SimulatorConfiguration = {
    ...config,
    business: { ...config.business, industry: stable.business.industry, customIndustry: stable.business.customIndustry },
    structure: stable.structure,
    features: stable.features,
  };
  return { shown, pending: true };
}

/** Réservé aux tests : oublie l'état des photographies déjà chargées. */
export function resetPhotoSync() {
  ready.clear();
  settled.clear();
}
