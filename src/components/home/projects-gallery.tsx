"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./projects.module.css";

export interface Slide {
  id: string;
  name: string;
  content: React.ReactNode;
}

/** Durée de la transition entre deux projets. La durée d'affichage (5 s) est
 *  celle de l'animation de progression, dans projects.module.css. */
const TRANSITION_MS = 800;
/** Cartes rangées de part et d'autre de la carte centrale. */
const SIDE = 2;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const two = (n: number) => String(n).padStart(2, "0");
const wrap = (n: number, count: number) => ((n % count) + count) % count;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Galerie horizontale en boucle, à défilement natif au doigt et défilement
 * automatique. La position est un entier sans borne : cinq cartes sont rangées
 * autour d'elle, identifiées par leur rang. Quand la position avance, les cartes
 * visibles restent les mêmes nœuds et une carte s'ajoute hors champ : la boucle
 * ne saute jamais.
 */
export function ProjectsGallery({ intro, slides, empty }: { intro: React.ReactNode; slides: Slide[]; empty: React.ReactNode }) {
  const count = slides.length;
  const loop = count > 1;
  /** Position au centre une fois le mouvement terminé. */
  const [pos, setPos] = useState(0);
  /** Position la plus proche du centre, suivie pendant le mouvement. */
  const [near, setNear] = useState(0);
  const [moving, setMoving] = useState(false);
  /** Change à chaque arrêt : la progression repart de zéro. */
  const [cycle, setCycle] = useState(0);
  const [announce, setAnnounce] = useState("");
  // Défilement automatique : inactif avant l'hydratation et avec « mouvement réduit ».
  const [motionOk, setMotionOk] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const track = useRef<HTMLUListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);
  const animating = useRef(false);
  const touchingRef = useRef(false);
  const resizedAt = useRef(0);

  const positions = loop ? Array.from({ length: 2 * SIDE + 1 }, (_, i) => pos - SIDE + i) : [0];
  const home = loop ? SIDE : 0;
  const index = loop ? wrap(near, count) : 0;
  const auto = loop && motionOk;
  // Le défilement continue hors écran : on arrive sur la galerie déjà en mouvement.
  const paused = userPaused || hovering || focusing || touching || !tabVisible;

  const offsetOf = (slot: number) => {
    const list = track.current;
    const item = list?.children[slot] as HTMLElement | undefined;
    return list && item ? item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2 : 0;
  };

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    animating.current = false;
  }, []);

  const centre = useCallback(() => {
    track.current?.scrollTo({ left: offsetOf(home), behavior: "instant" });
  }, [home]);

  // Avant la peinture : les cartes réordonnées retrouvent exactement la même place à l'écran.
  useIsoLayoutEffect(centre, [centre, pos]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotionOk(!reduce.matches);
    const syncTab = () => setTabVisible(document.visibilityState === "visible");
    // Redimensionnement ou rotation : le projet affiché reste le même.
    const onResize = () => {
      resizedAt.current = performance.now();
      clearTimeout(timer.current);
      stop();
      setMoving(false);
      centre();
    };
    sync();
    syncTab();
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", syncTab);
    window.addEventListener("resize", onResize);
    return () => {
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", syncTab);
      window.removeEventListener("resize", onResize);
    };
  }, [centre, stop]);

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.35), { threshold: [0, 0.35] });
    observer.observe(list);
    return () => observer.disconnect();
  }, [count]);

  // Galerie à l'écran : les images des cartes hors champ sont chargées et décodées avant d'entrer.
  useEffect(() => {
    if (!inView) return;
    track.current?.querySelectorAll("img").forEach((img) => {
      img.loading = "eager";
      img.decode().catch(() => undefined);
    });
  }, [inView, pos]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      stop();
    },
    [stop],
  );

  /** Arrêt sur la case `slot` : elle devient le centre. */
  function settle(slot: number, byVisitor: boolean) {
    const next = pos + slot - home;
    setPos(next);
    setNear(next);
    setMoving(false);
    setCycle((value) => value + 1);
    if (byVisitor && next !== pos) setAnnounce(`Projet ${wrap(next, count) + 1} sur ${count} : ${slides[wrap(next, count)].name}`);
  }

  function nearestSlot() {
    const list = track.current;
    if (!list) return home;
    let best = 0;
    for (let slot = 1; slot < list.children.length; slot++)
      if (Math.abs(offsetOf(slot) - list.scrollLeft) < Math.abs(offsetOf(best) - list.scrollLeft)) best = slot;
    return best;
  }

  /** Défilement du visiteur (doigt, pavé tactile) : on attend qu'il s'arrête. */
  function waitForRest() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const list = track.current;
      if (!list || animating.current) return;
      if (touchingRef.current) return waitForRest();
      settle(nearestSlot(), true);
    }, 140);
  }

  function onScroll() {
    if (!loop || performance.now() - resizedAt.current < 250) return;
    const slot = nearestSlot();
    setNear(pos + slot - home);
    if (animating.current) return;
    // Un recentrage laisse la piste à sa place : ce n'est pas un mouvement.
    if (Math.abs((track.current?.scrollLeft ?? 0) - offsetOf(home)) < 2) return;
    setMoving(true);
    waitForRest();
  }

  /** Transition animée jusqu'à une case voisine. */
  function goTo(slot: number, byVisitor: boolean) {
    const list = track.current;
    if (!list || !loop || animating.current || slot < 0 || slot >= positions.length) return;
    clearTimeout(timer.current);
    const from = list.scrollLeft;
    const to = offsetOf(slot);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      list.scrollTo({ left: to, behavior: "instant" });
      settle(slot, byVisitor);
      return;
    }
    animating.current = true;
    setMoving(true);
    // Posé tout de suite : l'accroche doit être levée avant la première image.
    list.setAttribute("data-moving", "");
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / TRANSITION_MS));
      list.scrollLeft = from + (to - from) * ease(t);
      if (t < 1) {
        frame.current = requestAnimationFrame(tick);
        return;
      }
      animating.current = false;
      settle(slot, byVisitor);
    };
    frame.current = requestAnimationFrame(tick);
  }

  const step = (delta: number) => goTo(home + delta, true);
  const endTouch = () => {
    touchingRef.current = false;
    setTouching(false);
  };
  // Survol à la souris et focus clavier suspendent le défilement.
  const holds = {
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setHovering(true),
    onPointerLeave: () => setHovering(false),
    onFocus: (event: React.FocusEvent) => setFocusing(event.target.matches(":focus-visible")),
    onBlur: () => setFocusing(false),
    // Focus pris à la souris puis utilisé au clavier : c'est aussi un usage clavier.
    onKeyDown: () => setFocusing(true),
  };

  return (
    <>
      <div className={`ds-wrap ${styles.head}`}>
        {intro}
        {loop && (
          <div className={styles.controls}>
            <div className={styles.arrows} {...holds}>
              <button type="button" className={styles.prev} onClick={() => step(-1)}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 12H4M11 5l-7 7 7 7" />
                </svg>
                <span className="sr-only">Projet précédent</span>
              </button>
              <button type="button" className={styles.next} onClick={() => step(1)}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 12h17M13 5l7 7-7 7" />
                </svg>
                <span className="sr-only">Projet suivant</span>
              </button>
            </div>
            <div className={styles.counter} aria-hidden="true">
              <p>
                <b>{two(index + 1)}</b> / {two(count)}
              </p>
              <span>
                {slides.map((slide, i) => (
                  <i key={slide.id} data-on={i === index || undefined} data-auto={auto || undefined}>
                    {auto && i === index && !moving && (
                      <span
                        key={cycle}
                        className={styles.progress}
                        data-paused={paused || undefined}
                        onAnimationEnd={() => goTo(home + 1, false)}
                      />
                    )}
                  </i>
                ))}
              </span>
            </div>
            {/* Hors des zones de pause : « Reprendre » relance aussitôt le défilement. */}
            {auto && (
              <button type="button" className={styles.pause} onClick={() => setUserPaused((value) => !value)}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                  {userPaused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
                </svg>
                <span className="sr-only">{userPaused ? "Reprendre" : "Mettre en pause"} le défilement automatique</span>
              </button>
            )}
          </div>
        )}
      </div>

      {count === 0 ? (
        empty
      ) : (
        <ul
          ref={track}
          className={styles.track}
          data-single={!loop || undefined}
          data-moving={animating.current || undefined}
          tabIndex={loop ? 0 : undefined}
          aria-label="Projets : faites défiler, ou utilisez les flèches du clavier"
          {...holds}
          onScroll={onScroll}
          onTouchStart={() => {
            // Le doigt reprend la main, même au milieu d'une transition.
            stop();
            touchingRef.current = true;
            setTouching(true);
            waitForRest();
          }}
          onTouchEnd={endTouch}
          onTouchCancel={endTouch}
          onKeyDown={(event) => {
            setFocusing(true);
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            step(event.key === "ArrowRight" ? 1 : -1);
          }}
        >
          {positions.map((position, slot) => {
            const item = slides[wrap(position, count)];
            const current = position === (loop ? near : 0);
            // Les répétitions lointaines de la boucle sont ignorées des lecteurs d'écran.
            const repeated = loop && Math.abs(slot - home) > (count > 2 ? 1 : 0);
            return (
              <li
                key={position}
                className={styles.slide}
                data-current={current || undefined}
                data-side={current ? undefined : position < near ? "left" : "right"}
                aria-hidden={repeated || undefined}
                aria-label={`${item.name}, ${wrap(position, count) + 1} sur ${count}`}
                onClick={current ? undefined : () => goTo(slot, true)}
              >
                {/* Les cartes voisines ne reçoivent pas le focus : un clic les amène au centre. */}
                <div inert={!current}>{item.content}</div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </>
  );
}
