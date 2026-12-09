"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Eye, RotateCcw, SlidersHorizontal } from "lucide-react";
import { KeyButton } from "@/components/ui/key-cta";
import { stepNumber, stepRegistry } from "../config/steps";
import { businessErrors } from "../schemas/configuration";
import { useSimulator } from "../state/context";
import { STEP_COUNT } from "../state/reducer";
import { browserStorage, clearSaved, loadSaved, save } from "../state/persistence";
import type { SimulatorConfiguration } from "../types";
import type { SummaryPhase } from "../steps/step-summary";
import { ConfirmDialog } from "./confirm-dialog";
import { Intro } from "./intro";
import { PreviewPanel } from "./preview-panel";
import { Stepper } from "./stepper";
import { StepBusiness } from "../steps/step-business";
import s from "../simulator.module.css";

// Étapes 2 à 7 chargées à la demande (miniatures, icônes, formulaire de devis) :
// l'introduction et l'étape 1 restent légères.
const loadingStep = () => <p className={s.note}>Chargement de l&apos;étape…</p>;
const StepIdentity = dynamic(() => import("../steps/step-identity").then((m) => m.StepIdentity), { loading: loadingStep });
const StepContent = dynamic(() => import("../steps/step-content").then((m) => m.StepContent), { loading: loadingStep });
const StepStructure = dynamic(() => import("../steps/step-structure").then((m) => m.StepStructure), { loading: loadingStep });
const StepFeatures = dynamic(() => import("../steps/step-features").then((m) => m.StepFeatures), { loading: loadingStep });
const StepSummary = dynamic(() => import("../steps/step-summary").then((m) => m.StepSummary), { loading: loadingStep });
// Les miniatures (6 rendus complets) ne sont chargées qu'à l'étape 2.
const StepDirection = dynamic(() => import("../steps/step-direction").then((m) => m.StepDirection), {
  loading: () => <p className={s.note}>Chargement des directions…</p>,
});

export function Simulator() {
  const { state, dispatch, reset } = useSimulator();
  const { step, visited, config } = state;
  const [started, setStarted] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [narrow, setNarrow] = useState(false);
  const [savedConfig, setSavedConfig] = useState<SimulatorConfiguration | null>(null);
  const [persist, setPersist] = useState(false);
  const [announce, setAnnounce] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  // Phase de l'étape 7 (récapitulatif → formulaire → envoyé) : la barre d'actions persistante porte l'action principale.
  const [summaryPhase, setSummaryPhase] = useState<SummaryPhase>("summary");
  const [phaseStep, setPhaseStep] = useState(step);
  if (phaseStep !== step) {
    setPhaseStep(step);
    setSummaryPhase("summary");
  }

  // Écran étroit : bascule Personnaliser / Aperçu, format mobile par défaut.
  useEffect(() => {
    const media = window.matchMedia("(max-width: 959px)");
    const apply = () => setNarrow(media.matches);
    apply();
    media.addEventListener("change", apply);
    if (window.matchMedia("(max-width: 699px)").matches) dispatch({ type: "device", device: "mobile" });
    return () => media.removeEventListener("change", apply);
  }, [dispatch]);

  useEffect(() => {
    setSavedConfig(loadSaved(browserStorage()));
  }, []);

  // Barres collées (haut : progression et onglets ; bas : actions) : un élément qui reçoit le focus au clavier
  // n'est jamais masqué par elles, même partiellement (WCAG 2.2 · 2.4.11). Le navigateur ne défile pas pour
  // un élément déjà en partie visible : on le révèle ici.
  useEffect(() => {
    if (!started || !narrow) return;
    const root = rootRef.current;
    if (!root) return;
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el || !(el instanceof HTMLElement) || el.closest("[data-sticky-bar]")) return;
      const bars = [...root.querySelectorAll<HTMLElement>("[data-sticky-bar]")];
      const r = el.getBoundingClientRect();
      for (const bar of bars) {
        const b = bar.getBoundingClientRect();
        if (b.width === 0) continue;
        const top = bar.dataset.stickyBar === "top";
        if (top && r.top < b.bottom && r.bottom > b.top) window.scrollBy({ top: r.top - b.bottom - 16, behavior: "instant" });
        if (!top && r.bottom > b.top && r.top < b.bottom) window.scrollBy({ top: r.bottom - b.top + 16, behavior: "instant" });
      }
    };
    root.addEventListener("focusin", onFocus);
    return () => root.removeEventListener("focusin", onFocus);
  }, [started, narrow, tab]);

  // Dès l'entrée dans le studio, les étapes suivantes sont préchargées en tâche de fond :
  // aucune attente au changement d'étape, sans alourdir l'introduction.
  useEffect(() => {
    if (!started) return;
    const load = () => {
      void import("../steps/step-direction");
      void import("../steps/step-identity");
      void import("../steps/step-content");
      void import("../steps/step-structure");
      void import("../steps/step-features");
      void import("../steps/step-summary");
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load);
    else setTimeout(load, 300);
  }, [started]);

  // Sauvegarde locale : uniquement la configuration textuelle, et seulement si le visiteur l'a demandé.
  useEffect(() => {
    if (!persist) return;
    const t = setTimeout(() => save(browserStorage(), config), 400);
    return () => clearTimeout(t);
  }, [persist, config]);

  // À chaque changement d'étape : annonce et focus sur le titre (pas au premier affichage).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!started) return;
    setAnnounce(`Étape ${step + 1} sur ${STEP_COUNT} : ${stepRegistry[step].title}`);
    headingRef.current?.focus({ preventScroll: true });
    // Chaque étape démarre en haut : la barre d'actions (étape suivante, devis) reste donc toujours collée au bas de l'écran.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (narrow && tab === "edit") panelRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniquement au changement d'étape
  }, [step, started]);

  const errors = businessErrors(config);
  const businessOk = Object.keys(errors).length === 0;
  const blockedAfter = businessOk ? STEP_COUNT - 1 : 0;

  const go = useCallback(
    (i: number) => {
      if (i > 0 && !businessOk) {
        setShowErrors(true);
        dispatch({ type: "step", step: 0 });
        return;
      }
      dispatch({ type: "step", step: i });
    },
    [businessOk, dispatch],
  );

  const def = stepRegistry[step];
  const body = (() => {
    switch (step) {
      case 0:
        return <StepBusiness showErrors={showErrors} />;
      case 1:
        return <StepDirection />;
      case 2:
        return <StepIdentity />;
      case 3:
        return <StepContent />;
      case 4:
        return <StepStructure />;
      case 5:
        return <StepFeatures />;
      default:
        return <StepSummary onEdit={go} phase={summaryPhase} onPhase={setSummaryPhase} />;
    }
  })();

  if (!started) {
    return (
      <Intro
        onStart={() => {
          window.scrollTo({ top: 0 });
          setStarted(true);
        }}
        saved={savedConfig !== null}
        onRestore={() => {
          if (savedConfig) dispatch({ type: "restore", config: savedConfig });
          setPersist(true);
          setStarted(true);
        }}
        onForget={() => {
          clearSaved(browserStorage());
          setSavedConfig(null);
        }}
      />
    );
  }

  const projectName = config.business.name.trim();
  const stepper = <Stepper step={step} visited={visited} onGo={go} blockedAfter={blockedAfter} />;
  const headActions = (
    <div className={s.headActions}>
      <button
        type="button"
        className={s.headButton}
        onClick={() => {
          window.scrollTo({ top: 0 });
          setStarted(false);
        }}
      >
        <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        <span>Introduction</span>
      </button>
      <button type="button" className={s.headButton} onClick={() => setConfirmReset(true)}>
        <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
        <span>Recommencer</span>
      </button>
    </div>
  );
  const nextStep = step < STEP_COUNT - 1 ? stepRegistry[step + 1] : null;

  return (
    <div ref={rootRef} className={s.workspace} data-tab={tab}>
      <p className={s.srOnly} role="status" aria-live="polite">
        {announce}
      </p>

      {/*
        Écran étroit : la page défile sous l'en-tête collant du site. La progression,
        les actions globales et les onglets forment donc une barre collée sous cet
        en-tête : aucun contrôle ne peut passer, même en partie, sous l'en-tête.
        Seul le titre (non interactif) défile. Grand écran : disposition inchangée.
      */}
      <div className={s.workspaceHead}>
        <div className={s.studioBrand}>
          <h1 className={s.workspaceTitle}>Votre studio de création</h1>
          <p className={s.projectName}>{projectName ? <>Projet · <b>{projectName}</b></> : "Donnez forme à votre futur site."}</p>
        </div>
        {!narrow && stepper}
        {!narrow && headActions}
      </div>

      {narrow && (
        <div className={s.workspaceBar} data-sticky-bar="top">
          <div className={s.workspaceBarRow}>
            {stepper}
            {headActions}
          </div>
          <div className={s.tabs} role="group" aria-label="Mode d'affichage">
            <button type="button" aria-pressed={tab === "edit"} onClick={() => setTab("edit")}>
              <SlidersHorizontal size={17} strokeWidth={2} aria-hidden="true" />
              Personnaliser
            </button>
            <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>
              <Eye size={17} strokeWidth={2} aria-hidden="true" />
              Aperçu
            </button>
            <span className={s.tabsThumb} aria-hidden="true" />
          </div>
        </div>
      )}

      <div className={s.panels}>
        <section ref={panelRef} className={s.configPanel} aria-label="Configuration" data-active={!narrow || tab === "edit" ? "" : undefined}>
          <div ref={scrollRef} className={s.configScroll}>
            <div key={step} className={s.stepView}>
              <p className={s.stepKicker}>
                Étape {stepNumber(step)} <span aria-hidden="true">/</span> {stepNumber(STEP_COUNT - 1)}
              </p>
              <h2 ref={headingRef} tabIndex={-1} className={s.stepTitle}>
                {def.title}
              </h2>
              <p className={s.stepIntro}>{def.intro}</p>
              <div className={s.stepBody}>{body}</div>

              {step === STEP_COUNT - 1 && (
                <div className={s.persist}>
                  <label>
                    <input
                      type="checkbox"
                      checked={persist}
                      onChange={(e) => {
                        setPersist(e.target.checked);
                        if (!e.target.checked) {
                          clearSaved(browserStorage());
                          setSavedConfig(null);
                        }
                      }}
                    />
                    <span>Enregistrer ma configuration sur cet appareil</span>
                  </label>
                  <small>Seuls les textes et choix sont conservés (jamais les photographies, le logo ni vos coordonnées). Décochez pour tout effacer.</small>
                </div>
              )}
            </div>
          </div>
          <div className={s.stepNav} data-sticky-bar="bottom">
            <button type="button" className={s.backButton} disabled={step === 0} onClick={() => go(step - 1)}>
              <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
              <span>Retour</span>
            </button>
            {nextStep && (
              <KeyButton type="button" compact onClick={() => (businessOk ? go(step + 1) : (setShowErrors(true), dispatch({ type: "step", step: 0 })))}>
                {nextStep.cta}
                <span className={s.srOnly}>, étape suivante</span>
              </KeyButton>
            )}
            {!nextStep && summaryPhase === "summary" && (
              <KeyButton type="button" compact onClick={() => setSummaryPhase("form")}>
                Recevoir mon devis personnalisé
              </KeyButton>
            )}
          </div>
        </section>

        <div className={s.previewColumn} data-active={!narrow || tab === "preview" ? "" : undefined}>
          <PreviewPanel active={!narrow || tab === "preview"} />
          {narrow && (
            <div className={s.stepNav} data-tone="dark">
              <button type="button" className={s.backButton} onClick={() => setTab("edit")}>
                <SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />
                <span>Retour à la personnalisation</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Recommencer la simulation ?"
        text="Votre configuration, votre logo et vos photographies seront effacés de cet appareil."
        confirmLabel="Tout effacer"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          clearSaved(browserStorage());
          setSavedConfig(null);
          setPersist(false);
          setShowErrors(false);
          reset();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
