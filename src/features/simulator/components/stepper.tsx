"use client";

import { memo, useEffect, useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { stepNumber, stepRegistry } from "../config/steps";
import s from "../simulator.module.css";

/**
 * Progression du parcours. Une seule liste de boutons (navigation existante
 * inchangée : une étape n'est atteignable que si elle a été visitée ou suit
 * immédiatement l'étape courante, et jamais au-delà du blocage de validation).
 * Bureau : frise horizontale. Écran étroit : résumé « 02 / 07 — Votre style »,
 * barre de progression et liste dépliable des étapes.
 */
export const Stepper = memo(function Stepper({ step, visited, onGo, blockedAfter }: { step: number; visited: number[]; onGo: (i: number) => void; blockedAfter: number }) {
  const total = stepRegistry.length;
  const listId = useId();
  const [open, setOpen] = useState(false);
  // La liste dépliée se referme dès que l'étape change.
  useEffect(() => setOpen(false), [step]);
  const ratio = step / (total - 1);

  return (
    <nav aria-label="Progression" className={s.stepper} data-open={open || undefined} style={{ "--ratio": ratio } as React.CSSProperties}>
      <div className={s.stepperCompact}>
        <p className={s.progressText}>
          <span className={s.progressCount}>
            {stepNumber(step)} / {stepNumber(total - 1)}
          </span>
          <span aria-hidden="true"> — </span>
          <span>{stepRegistry[step].name}</span>
        </p>
        <button type="button" className={s.stepsToggle} aria-expanded={open} aria-controls={listId} onClick={() => setOpen((o) => !o)}>
          Étapes
          <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <div className={s.progressBar} aria-hidden="true">
        <span />
      </div>
      <ol id={listId} className={s.steps}>
        {stepRegistry.map((st, i) => {
          const reachable = i <= blockedAfter && (visited.includes(i) || i <= step + 1);
          const state = i === step ? "current" : visited.includes(i) ? "done" : "upcoming";
          return (
            <li key={st.id} data-state={state}>
              <button type="button" aria-current={i === step ? "step" : undefined} data-state={state} disabled={!reachable} onClick={() => onGo(i)}>
                <span className={s.stepDot} aria-hidden="true">
                  {state === "done" ? <Check size={14} strokeWidth={3} /> : i + 1}
                </span>
                <span className={s.stepShort}>{st.short}</span>
                <span className={s.srOnly}>{`, étape ${i + 1} : ${st.title}${state === "done" ? " (parcourue)" : ""}`}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
});
