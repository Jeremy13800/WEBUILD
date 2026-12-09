"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Info } from "lucide-react";
import { directionRegistry, directionShort } from "../config/directions";
import { SitePreview } from "../preview/site-preview";
import { reducer, initialState } from "../state/reducer";
import { useSimulator } from "../state/context";
import type { DirectionId } from "../types";
import { Note } from "../components/fields";
import s from "../simulator.module.css";

const THUMB_WIDTH = 1100;

/** Miniature : le vrai rendu de la direction (en-tête et hero), mis à l'échelle. */
function Thumb({ direction }: { direction: DirectionId }) {
  const { state } = useSimulator();
  const config = useMemo(() => {
    // Direction appliquée à la configuration réelle du visiteur.
    const next = reducer({ ...initialState(state.config), media: state.media }, { type: "direction", direction });
    return { ...next.config, structure: { ...next.config.structure, sections: ["accueil" as const] }, features: [] };
  }, [state.config, state.media, direction]);
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / THUMB_WIDTH));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={s.thumb} aria-hidden="true">
      <div className={s.thumbInner} style={{ width: THUMB_WIDTH, transform: `scale(${scale})` }}>
        <SitePreview config={config} media={state.media} studio />
      </div>
    </div>
  );
}

export function StepDirection() {
  const { state, dispatch } = useSimulator();
  return (
    <fieldset className={s.group}>
      <legend>
        <span>Directions artistiques</span>
        <span className={s.legendAside}>6 univers</span>
      </legend>
      <div className={s.directions}>
        {directionRegistry.map((d) => {
          const selected = state.config.direction === d.id;
          return (
            <label key={d.id} className={s.direction} data-selected={selected || undefined}>
              <input type="radio" name="direction" value={d.id} checked={selected} onChange={() => dispatch({ type: "direction", direction: d.id })} />
              <Thumb direction={d.id} />
              <span className={s.directionText}>
                <span className={s.directionName}>
                  <i>{d.number}</i> {d.name}
                </span>
                <small>{directionShort[d.id]}</small>
              </span>
              <span className={s.cardMark} aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
            </label>
          );
        })}
      </div>
      <Note icon={<Info size={16} strokeWidth={2} aria-hidden="true" />}>Chaque miniature est le vrai rendu de votre site. Changez de direction à tout moment : vos textes et vos photographies sont conservés.</Note>
    </fieldset>
  );
}
