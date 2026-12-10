"use client";

import { useEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import styles from "./simulator-preview.module.css";

/**
 * Vrais rendus du moteur d'aperçu (même entreprise fictive, mêmes contenus,
 * trois directions). La bascule repose sur des boutons radio natifs et `:has()` ;
 * le script ne sert qu'à demander les images à l'approche de la section : le
 * chargement différé natif anticipe de plus d'un écran et retarderait l'accueil.
 */
const DEMOS = [
  { id: "signature", name: "Signature" },
  { id: "editorial", name: "Editorial" },
  { id: "naturel", name: "Naturel" },
] as const;

/** Format ordinateur ou, sous 640 px, le rendu téléphone (lisible sans zoom). */
function Capture({ id, alt }: { id: string; alt: string }) {
  const base = `/images/home/simulateur-${id}`;
  // Même `sizes` pour l'écran et la vignette : un seul fichier téléchargé par direction.
  const { props: desktop } = getImageProps({
    src: `${base}.webp`,
    alt,
    width: 1440,
    height: 900,
    sizes: "(min-width: 1536px) 820px, (min-width: 960px) 54vw, 92vw",
    loading: "eager",
  });
  const { props: mobile } = getImageProps({ src: `${base}-mobile.webp`, alt, width: 780, height: 1040, sizes: "90vw", quality: 65 });

  return (
    <picture>
      <source media="(max-width: 639px)" srcSet={mobile.srcSet} sizes={mobile.sizes} width={780} height={1040} />
      <img {...desktop} alt={alt} />
    </picture>
  );
}

const screenAlt = (name: string) => `Aperçu produit par le simulateur, direction ${name}`;

export function SimulatorDemo() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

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
        <span className={styles.key} aria-hidden="true" />
      </div>

      <fieldset className={styles.choices}>
        <legend className="sr-only">Voir la même activité dans une autre direction artistique</legend>
        {DEMOS.map((demo, index) => (
          <label key={demo.id}>
            <input type="radio" name="apercu-direction" value={demo.id} defaultChecked={index === 0} className="sr-only" />
            <span className={styles.thumb} aria-hidden="true">
              {near && <Capture id={demo.id} alt="" />}
            </span>
            <span className={styles.name}>{demo.name}</span>
          </label>
        ))}
      </fieldset>

      <figcaption className={styles.caption}>
        Une même activité, trois univers. Entreprise fictive, photographie d’illustration générée par IA.
      </figcaption>
    </figure>
  );
}
