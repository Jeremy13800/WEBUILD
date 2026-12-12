"use client";

import { useEffect, useRef } from "react";

/**
 * Deux réglages du hero, posés sur la section :
 * - la profondeur au mouvement de la souris (--px et --py, de -1 à 1), rien au
 *   tactile ni avec « mouvement réduit », aucune boucle permanente : une image
 *   n'est demandée que lorsque le pointeur bouge ;
 * - `data-offscreen` quand le hero n'est plus à l'écran, pour suspendre son
 *   halo (voir hero.module.css).
 */
export function HeroPointer() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) root.removeAttribute("data-offscreen");
      else root.setAttribute("data-offscreen", "");
    });
    visibility.observe(root);
    return () => visibility.disconnect();
  }, []);

  useEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const set = (x: number, y: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty("--px", x.toFixed(3));
        root.style.setProperty("--py", y.toFixed(3));
      });
    };
    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      set(((event.clientX - rect.left) / rect.width - 0.5) * 2, ((event.clientY - rect.top) / rect.height - 0.5) * 2);
    };
    const onLeave = () => set(0, 0);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <span ref={ref} hidden />;
}
