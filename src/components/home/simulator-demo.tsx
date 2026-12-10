"use client";

import { useEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import styles from "./simulator-preview.module.css";

/**
 * Vrais rendus du moteur d'aperçu (même entreprise fictive, mêmes contenus,
 * trois directions), qui défilent seuls. La bascule repose sur des boutons radio
 * natifs et `:has()`. Les images ne sont demandées qu'à l'approche de la section :
 * le chargement différé natif anticipe de plus d'un écran et retarderait l'accueil.
 * La durée d'affichage est celle de l'animation de progression (CSS).
 */
const DEMOS = [
  { id: "signature", name: "Signature" },
  { id: "editorial", name: "Editorial" },
  { id: "naturel", name: "Naturel" },
] as const;

const MOBILE = { width: 780, height: 1040 } as const;

/** Format ordinateur ou, sous 640 px, le rendu téléphone (lisible sans zoom). */
function Capture({ id, alt }: { id: string; alt: string }) {
  const base = `/images/home/simulateur-${id}`;
  const { props: desktop } = getImageProps({
    src: `${base}.webp`,
    alt,
    width: 1440,
    height: 900,
    sizes: "(min-width: 1536px) 1408px, 92vw",
    loading: "eager",
  });
  const { props: mobile } = getImageProps({ src: `${base}-mobile.webp`, alt, ...MOBILE, sizes: "90vw", quality: 65 });

  return (
    <picture>
      <source media="(max-width: 639px)" srcSet={mobile.srcSet} sizes={mobile.sizes} {...MOBILE} />
      <img {...desktop} alt={alt} />
    </picture>
  );
}

/** Le même rendu au format téléphone, posé sur la fenêtre (dès 640 px). */
function Phone({ id }: { id: string }) {
  const { props } = getImageProps({ src: `/images/home/simulateur-${id}-mobile.webp`, alt: "", ...MOBILE, sizes: "280px", quality: 65 });
  // Chargement différé natif : masqué sous 640 px, il n'y est jamais demandé.
  // eslint-disable-next-line @next/next/no-img-element -- attributs fournis par getImageProps
  return <img {...props} alt="" />;
}

const screenAlt = (name: string) => `Aperçu produit par le simulateur, direction ${name}`;

export function SimulatorDemo() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(0);
  /** Change à chaque choix : la progression repart de zéro. */
  const [cycle, setCycle] = useState(0);
  // Défilement automatique : inactif avant l'hydratation et avec « mouvement réduit ».
  const [motionOk, setMotionOk] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const auto = motionOk && near;
  const paused = userPaused || hovering || focusing || !tabVisible;
  const show = (index: number) => {
    setActive(index);
    setCycle((value) => value + 1);
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotionOk(!reduce.matches);
    const syncTab = () => setTabVisible(document.visibilityState === "visible");
    sync();
    syncTab();
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", syncTab);
    return () => {
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", syncTab);
    };
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        // Aussi si la section a déjà été dépassée (lien d'ancre, retour arrière).
        if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <figure ref={ref} className={styles.demo}>
      <div className={styles.controls}>
        {/* Le survol de l'aperçu ne l'arrête pas : seuls les choix et le bouton le font. */}
        <fieldset
          className={styles.choices}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          onFocus={(event) => setFocusing(event.target.matches(":focus-visible"))}
          onBlur={() => setFocusing(false)}
        >
          <legend className="sr-only">Voir la même activité dans une autre direction artistique</legend>
          {DEMOS.map((demo, index) => (
            <label key={demo.id}>
              <input
                type="radio"
                name="apercu-direction"
                value={demo.id}
                checked={index === active}
                onChange={() => show(index)}
                className="sr-only"
              />
              <span className={styles.track} aria-hidden="true">
                {auto && index === active && (
                  <span
                    key={cycle}
                    className={styles.progress}
                    data-paused={paused || undefined}
                    onAnimationEnd={() => show((active + 1) % DEMOS.length)}
                  />
                )}
              </span>
              <span className={styles.name}>{demo.name}</span>
            </label>
          ))}
        </fieldset>
        {motionOk && (
          <button type="button" className={styles.pause} onClick={() => setUserPaused((value) => !value)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              {userPaused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
            </svg>
            <span className="sr-only">{userPaused ? "Reprendre" : "Mettre en pause"} le défilement des aperçus</span>
          </button>
        )}
      </div>

      <div className={styles.stage}>
        <div className={styles.window}>
          <div className={styles.bar} aria-hidden="true">
            <i />
            <i />
            <i />
            <span>Aperçu du simulateur</span>
          </div>
          <div className={styles.screen}>
            {DEMOS.map((demo) => (
              <div key={demo.id} data-demo={demo.id}>
                {near && <Capture id={demo.id} alt={screenAlt(demo.name)} />}
              </div>
            ))}
            <noscript>
              <div data-demo="signature">
                <Capture id="signature" alt={screenAlt("Signature")} />
              </div>
            </noscript>
          </div>
        </div>
        <div className={styles.phone} aria-hidden="true">
          {DEMOS.map((demo) => (
            <div key={demo.id} data-demo={demo.id}>
              {near && <Phone id={demo.id} />}
            </div>
          ))}
        </div>
      </div>

      <figcaption className={styles.caption}>
        Une même activité, trois univers. Entreprise fictive, photographie d’illustration générée par IA.
      </figcaption>
    </figure>
  );
}
