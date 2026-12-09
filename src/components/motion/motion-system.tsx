"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Révélations au défilement : pose `data-visible` sur chaque `[data-reveal]`
 * entrant dans la fenêtre. Voir styles/system.css.
 *
 * Aucun contenu ne dépend de ce composant : l'état masqué n'existe que si le
 * script d'amorçage (app/layout.tsx) a posé `data-motion="on"`, et ce même
 * script le retire si le composant ne démarre jamais.
 */
export function MotionSystem() {
  const pathname = usePathname();

  useEffect(() => {
    (window as Window & { __motionReady?: boolean }).__motionReady = true;
    const root = document.documentElement;
    if (root.dataset.motion !== "on") return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    /** Marque la fin de l'entrée, délai éventuel compris. */
    const settle = (el: Element) => {
      const delay = parseFloat((el as HTMLElement).style.getPropertyValue("--delay")) || 0;
      timers.push(setTimeout(() => el.setAttribute("data-done", ""), delay + 1000));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Révélé aussi si l'élément a été dépassé (lien d'ancre, retour arrière).
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
          entry.target.setAttribute("data-visible", "");
          settle(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );

    const watch = () =>
      document.querySelectorAll("[data-reveal]:not([data-visible])").forEach((el) => observer.observe(el));
    watch();
    // Contenu ajouté après coup (navigation, chargement différé).
    const mutations = new MutationObserver(watch);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      timers.forEach(clearTimeout);
      document.querySelectorAll("[data-visible]:not([data-done])").forEach((el) => el.setAttribute("data-done", ""));
    };
  }, [pathname]);

  return null;
}
