"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { DEMO_PHOTO_DISCLAIMER } from "../config/demo-photos";
import { getDirection } from "../config/directions";
import { SitePreview } from "../preview/site-preview";
import { CYCLE_MS, DEMO_MEDIA, DEMO_UNIVERSES, PRE_AUTO_MS, PRE_MANUAL_MS, buildStep } from "./demo-data";
import s from "./demo-hero.module.css";

const U = DEMO_UNIVERSES;
/** Le premier univers est déjà complet au chargement : la séquence reprend en cours de lecture. */
const INITIAL_ELAPSED = 3900;
const COMPACT_BELOW = 560;

/** Largeur logique de rendu : le layout du moteur est celui d'une vraie fenêtre. */
const desktopWidth = (w: number) => (w < 520 ? 720 : 1280);
const phoneWidth = () => 390;

/* ---------- Photographies : préchargement et état « prête » ---------- */
const ready = new Set<string>();
const loading = new Map<string, Promise<void>>();
const photoUrl = (i: number, small: boolean) => {
  const p = U[i].photo;
  return p ? (small ? p.srcSmall : p.src) : null;
};
function loadPhoto(url: string | null): Promise<void> {
  if (!url || ready.has(url)) return Promise.resolve();
  const known = loading.get(url);
  if (known) return known;
  const task = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    const done = () => {
      ready.add(url);
      resolve();
    };
    // Une erreur de chargement ne doit jamais figer la démonstration.
    if (img.decode) img.decode().then(done, done);
    else {
      img.onload = done;
      img.onerror = done;
    }
  });
  loading.set(url, task);
  return task;
}

/** Rend ses enfants à une largeur logique puis les met à l'échelle de leur cadre. */
function Fit({ widthFor, className, children }: { widthFor: (w: number) => number; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<{ lw: number; k: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w <= 0) return;
      const lw = widthFor(w);
      const k = w / lw;
      setM((p) => (p && p.lw === lw && Math.abs(p.k - k) < 0.002 ? p : { lw, k }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthFor]);
  return (
    <div ref={ref} className={className} data-ready={m ? "" : undefined} style={m ? ({ "--lw": `${m.lw}px`, "--k": m.k } as React.CSSProperties) : undefined}>
      {children}
    </div>
  );
}

/** Un site complet empilé ; il apparaît par fondu d'opacité (transition, donc interruptible sans saut). */
const Layer = memo(function Layer({ index, small, instant }: { index: number; small: boolean; instant: boolean }) {
  const [on, setOn] = useState(instant);
  useEffect(() => {
    if (instant) return;
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setOn(true))));
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [instant]);
  return (
    <div className={s.layer} data-on={on ? "" : undefined} data-universe={U[index].id}>
      <div className={s.canvas}>
        <SitePreview config={U[index].config} media={DEMO_MEDIA} small={small} />
      </div>
    </div>
  );
});

/**
 * Pile de calques : le nouvel univers est empilé au-dessus du précédent (ordre
 * du DOM stable, jamais de z-index qui change). Un changement pendant un fondu
 * empile simplement un calque de plus ; la pile n'est réduite qu'une fois le
 * calque du dessus entièrement opaque, donc aucun flash ni saut.
 */
function Screen({ id, small, reduced }: { id: number; small: boolean; reduced: boolean }) {
  const [st, setSt] = useState({ n: 0, items: [{ key: 0, id, instant: true }] });
  const top = st.items[st.items.length - 1];
  if (top.id !== id) {
    const item = { key: st.n + 1, id, instant: reduced };
    setSt({ n: st.n + 1, items: reduced ? [item] : [...st.items, item] });
  }
  const topKey = top.key;
  useEffect(() => {
    if (st.items.length < 2) return;
    const t = setTimeout(() => setSt((p) => (p.items[p.items.length - 1].key === topKey ? { ...p, items: [p.items[p.items.length - 1]] } : p)), 900);
    return () => clearTimeout(t);
  }, [st.items.length, topKey]);
  return (
    <>
      {st.items.map((it) => (
        <Layer key={it.key} index={it.id} small={small} instant={it.instant} />
      ))}
    </>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
      <path d="M2 6.5 4.8 9 10 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

/** Préparation en cours : univers visé (-1 = aucune), ligne atteinte, et site déjà autorisé à basculer. */
interface View {
  to: number;
  step: number;
  live: boolean;
}

const IDLE: View = { to: -1, step: -1, live: true };

function deriveView(elapsed: number, idx: number): View {
  if (elapsed < 0) return { to: idx, step: buildStep((elapsed + PRE_MANUAL_MS) / PRE_MANUAL_MS), live: false };
  const start = CYCLE_MS - PRE_AUTO_MS;
  if (elapsed >= start) return { to: (idx + 1) % U.length, step: buildStep((elapsed - start) / PRE_AUTO_MS), live: true };
  return IDLE;
}

interface Sequence {
  /** Univers cible (sélectionné). */
  idx: number;
  /** Univers affiché au moment où la séquence a démarré. */
  from: number;
  key: number;
  offset: number;
}

export function DemoHero() {
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [compact, setCompact] = useState(false);
  const [seq, setSeq] = useState<Sequence>({ idx: 0, from: 0, key: 0, offset: INITIAL_ELAPSED });
  const [view, setView] = useState<View>(IDLE);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [, bump] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const idxRef = useRef(0);
  const shownRef = useRef(0);
  const elapsed = useRef(INITIAL_ELAPSED);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    const stage = stageRef.current;
    if (stage) setCompact(stage.clientWidth < COMPACT_BELOW);
    setMounted(true);
    let ro: ResizeObserver | undefined;
    if (stage) {
      ro = new ResizeObserver(([e]) => setCompact(e.contentRect.width < COMPACT_BELOW));
      ro.observe(stage);
    }
    return () => {
      media.removeEventListener("change", apply);
      ro?.disconnect();
    };
  }, []);

  // Pause automatique : onglet masqué ou démonstration hors de l'écran.
  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    const el = rootRef.current;
    const io = el ? new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 }) : null;
    if (el && io) io.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
    };
  }, []);

  const ensure = useCallback(
    (i: number) => {
      const url = photoUrl(i, compact);
      if (url && !ready.has(url)) loadPhoto(url).then(() => bump((n) => n + 1));
    },
    [compact],
  );

  const running = mounted && !reduced && !userPaused && inView && tabVisible;

  const goTo = useCallback(
    (n: number, mode: "auto" | "manual") => {
      ensure(n);
      idxRef.current = n;
      // Automatique : l'univers était déjà préparé, le site bascule à l'instant où la barre redémarre.
      // Manuel : courte préparation (sauf pause ou mouvement réduit : tout est affiché d'emblée).
      const complete = reduced || (mode === "manual" && userPaused);
      elapsed.current = mode === "auto" ? 0 : complete ? INITIAL_ELAPSED : -PRE_MANUAL_MS;
      setView(deriveView(elapsed.current, n));
      setSeq((c) => ({ idx: n, from: shownRef.current, key: c.key + 1, offset: elapsed.current }));
    },
    [reduced, userPaused, ensure],
  );

  // Horloge en temps réel (pas de dérive) : la barre CSS et la bascule restent alignées.
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      elapsed.current += now - last;
      last = now;
      if (elapsed.current >= CYCLE_MS) {
        goTo((idxRef.current + 1) % U.length, "auto");
        return;
      }
      const v = deriveView(elapsed.current, idxRef.current);
      setView((p) => (p.to === v.to && p.step === v.step && p.live === v.live ? p : v));
    }, 50);
    return () => clearInterval(id);
  }, [running, goTo]);

  // Précharge la photographie du prochain univers, une fois le courant installé (jamais toutes d'emblée).
  useEffect(() => {
    if (!mounted) return;
    ensure(seq.idx);
    const t = setTimeout(() => ensure((seq.idx + 1) % U.length), 1600);
    return () => clearTimeout(t);
  }, [mounted, seq.idx, ensure]);

  /* Source de vérité : `shown` est l'univers réellement affiché (ordinateur, mobile, barre d'adresse).
     Il ne bascule vers la cible qu'à l'étape « aperçus » et une fois sa photographie prête. */
  const targetUrl = photoUrl(seq.idx, compact);
  const photoReady = !targetUrl || ready.has(targetUrl);
  const shown = view.live && photoReady ? seq.idx : seq.from;
  useEffect(() => {
    shownRef.current = shown;
  });

  // Panneau : pendant la préparation, les lignes passent une à une à l'univers visé ; sinon l'univers courant.
  const building = view.to >= 0;
  const rowU = (i: number) => (building ? (view.step >= i ? U[view.to] : U[shown]) : U[seq.idx]);
  const act = rowU(0);
  const nam = rowU(1);
  const pal = rowU(2);
  const dir = rowU(3);
  const dirDef = getDirection(dir.config.direction);
  const updating = building || shown !== seq.idx;
  const hot = (i: number) => (building && view.step === i ? "" : undefined);

  const playing = running;
  return (
    <div ref={rootRef} className={s.demo}>
      <p className={s.srOnly}>
        Démonstration animée, à titre d&apos;exemple : trois entreprises fictives (Atelier Horizon, Maison Sienne, Studio Éclipse) voient leur site se transformer selon l&apos;activité, les couleurs et la direction artistique choisies. Ce n&apos;est pas votre simulation.
      </p>

      <div ref={stageRef} className={s.stage} aria-hidden="true" inert data-shown={U[shown].id} data-target={U[seq.idx].id}>
        <i className={s.plate} data-demo="plate" />
        <div className={s.devices}>
          <div className={s.browser} data-demo="browser">
            <div className={s.browserBar}>
              <i />
              <i />
              <i />
              <span key={shown} className={s.url} data-demo="url">
                {U[shown].domain}
              </span>
            </div>
            <Fit widthFor={desktopWidth} className={s.fit}>
              {mounted && <Screen id={shown} small={compact} reduced={reduced} />}
            </Fit>
          </div>
          <div className={s.phone} data-demo="phone">
            <Fit widthFor={phoneWidth} className={s.fit}>
              {mounted && <Screen id={shown} small={compact} reduced={reduced} />}
            </Fit>
          </div>
        </div>

        <div className={s.panel} data-demo="panel">
          <p className={s.panelHead}>
            <span>Personnalisation</span>
            <span className={s.tag}>Exemple fictif</span>
          </p>
          <dl className={s.rows}>
            <div className={s.row} data-hot={hot(0)}>
              <dt>Activité</dt>
              <dd key={act.id} className={s.pop}>
                <span className={s.chip}>{act.sector}</span>
              </dd>
            </div>
            <div className={s.row} data-hot={hot(1)}>
              <dt>Nom</dt>
              <dd key={nam.id} className={s.pop}>
                {nam.name}
              </dd>
            </div>
            <div className={s.row} data-hot={hot(2)}>
              <dt>Palette</dt>
              <dd key={pal.id} className={s.pop}>
                <span className={s.swatches}>
                  {pal.swatches.map((c, i) => (
                    <i key={i} style={{ background: c }} />
                  ))}
                </span>
                <span className={s.palName}>{pal.paletteName}</span>
              </dd>
            </div>
            <div className={s.row} data-hot={hot(3)}>
              <dt>Direction</dt>
              <dd key={dir.id} className={s.pop}>
                <span className={s.dirNum}>{dirDef.number}</span> {dirDef.name}
                <small className={s.mood}>{dir.mood}</small>
              </dd>
            </div>
            <div className={s.row} data-hot={updating ? "" : undefined}>
              <dt>Aperçu</dt>
              <dd className={s.updates} data-state={updating ? "updating" : "done"}>
                {updating ? (
                  <span className={s.pending}>Mise à jour…</span>
                ) : (
                  <>
                    <span data-on="">
                      <Check /> Ordinateur
                    </span>
                    <span data-on="">
                      <Check /> Mobile
                    </span>
                  </>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className={s.controls}>
        <ul className={s.picker} aria-label="Exemples de démonstration">
          {U.map((u, i) => (
            <li key={u.id}>
              <button
                type="button"
                className={s.pick}
                aria-pressed={i === seq.idx}
                data-demo-pick={i + 1}
                onPointerEnter={() => ensure(i)}
                onFocus={() => ensure(i)}
                onClick={() => i !== seq.idx && goTo(i, "manual")}
              >
                <span className={s.pickNum}>0{i + 1}</span>
                <span className={s.pickName}>
                  <span className={s.long}>{u.name}</span>
                  <span className={s.short}>{u.name.split(" ")[1]}</span>
                  <span className={s.srOnly}>
                    , exemple {i + 1} sur {U.length} : {u.sector.toLowerCase()}
                  </span>
                </span>
                <span className={s.line} aria-hidden="true">
                  {i === seq.idx && (
                    <i
                      key={seq.key}
                      data-static={reduced ? "" : undefined}
                      style={{
                        animationDuration: `${CYCLE_MS}ms`,
                        animationDelay: `${-seq.offset}ms`,
                        animationPlayState: playing ? "running" : "paused",
                      }}
                    />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!reduced && (
          <button type="button" className={s.pause} onClick={() => setUserPaused((p) => !p)}>
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
              {userPaused ? <path d="M3 1.5 10.5 6 3 10.5Z" fill="currentColor" /> : <path d="M2.5 1.5h2.6v9H2.5zM6.9 1.5h2.6v9H6.9z" fill="currentColor" />}
            </svg>
            {userPaused ? "Reprendre la démonstration" : "Mettre en pause"}
          </button>
        )}
        <p className={s.note}>{DEMO_PHOTO_DISCLAIMER}</p>
      </div>
    </div>
  );
}
