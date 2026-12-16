import Link from "next/link";
import { getImageProps } from "next/image";
import { KeyLink } from "@/components/ui/key-cta";
import type { Focus } from "@/data/focus";
import styles from "./focus-hero.module.css";

/** Décor horizontal dès la tablette, et sur les téléphones tournés. */
const WIDE_SOURCE = "(min-width: 640px), (orientation: landscape) and (max-height: 500px)";

/**
 * « Le Focus » : l'ouverture d'une étude de projet. Le propos à gauche, la mise
 * en scène à droite ; en dessous de 1024 px, le propos puis la scène. Un seul
 * des deux décors est téléchargé, selon la forme de l'écran.
 */
export function FocusHero({ focus, number, name, liveUrl }: { focus: Focus; number: number; name: string; liveUrl?: string }) {
  const common = { alt: focus.alt };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, ...focus.wide, quality: 86, sizes: "100vw" });
  const { props: narrow } = getImageProps({ ...common, ...focus.narrow, quality: 80, sizes: "100vw" });

  return (
    <section className={styles.hero} aria-labelledby="page-title">
      <div className={styles.copy}>
        <p className={styles.kicker}>Étude de projet — {String(number).padStart(2, "0")}</p>
        <h1 id="page-title" className={styles.title}>
          {name}
        </h1>
        <p className={styles.tagline}>
          {focus.tagline[0]} <em>{focus.tagline[1]}</em>
        </p>
        <p className={styles.description}>{focus.description}</p>
        <div className={styles.actions}>
          {liveUrl && (
            <KeyLink href={liveUrl} external>
              Voir le site en ligne
            </KeyLink>
          )}
          <Link href="/realisations" className={styles.back}>
            <span aria-hidden="true">←</span>
            <span>Retour aux projets sélectionnés</span>
          </Link>
        </div>
      </div>

      <div className={styles.scene}>
        <picture>
          <source media={WIDE_SOURCE} srcSet={wide} sizes="(min-width: 1024px) 100vw, 150vw" width={focus.wide.width} height={focus.wide.height} />
          <img {...narrow} alt={focus.alt} loading="eager" fetchPriority="high" />
        </picture>
      </div>

      {/* La marche vers la section suivante, soulignée d'un fil vert. */}
      <span className={styles.step} aria-hidden="true" />
      <span className={styles.seam} aria-hidden="true">
        <i />
      </span>
    </section>
  );
}
