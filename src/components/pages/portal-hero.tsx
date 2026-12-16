import { getImageProps } from "next/image";
import { Mouse } from "lucide-react";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./portal-hero.module.css";

/** Au-dessus : la composition horizontale. En dessous : texte puis sculpture. */
const WIDE = "(min-width: 1024px) and (min-aspect-ratio: 1/1)";

/**
 * Hero « Le Portail » de la page Réalisations. Une seule des deux photographies
 * est téléchargée : la balise <picture> choisit d'après la forme de l'écran.
 * La version horizontale est prolongée par design/preparer-portail.cjs.
 */
export function PortalHero({ href }: { href: string }) {
  const common = { alt: "", quality: 88 };
  const {
    props: { srcSet: wide, sizes: wideSizes },
  } = getImageProps({ ...common, src: "/images/realisations/portail-desktop.webp", width: 2272, height: 1191, sizes: "130vw" });
  const { props: narrow } = getImageProps({
    ...common,
    // Allégée (84 Ko au lieu de 163) : c'est l'élément LCP des téléphones.
    quality: 75,
    src: "/images/realisations/portail-mobile.webp",
    width: 1086,
    height: 1448,
    sizes: "100vw",
  });

  return (
    <section className={styles.hero} aria-labelledby="page-title">
      <div className={styles.copy}>
        <p className={styles.kicker}>Projets sélectionnés</p>
        <h1 id="page-title" className={styles.title}>
          <span className={styles.line}>
            <span>Des univers </span>
          </span>
          <span className={styles.line}>
            <span>différents. </span>
          </span>
          <span className={styles.line}>
            <span>
              Une même <em>exigence.</em>
            </span>
          </span>
        </h1>
        <p className={styles.lead}>
          Chaque projet raconte une histoire différente. Nous lui donnons une identité digitale singulière, où le design,
          la technique et l&apos;expérience prennent tout leur sens.
        </p>
        <div className={styles.action}>
          <KeyLink href={href}>Découvrir les projets</KeyLink>
        </div>
      </div>

      <div className={styles.scene} aria-hidden="true">
        <picture>
          <source media={WIDE} srcSet={wide} sizes={wideSizes} width={2272} height={1191} />
          <img {...narrow} alt="" loading="eager" fetchPriority="high" />
        </picture>
      </div>

      <p className={styles.scroll} aria-hidden="true">
        <i />
        <Mouse size={30} strokeWidth={1.4} />
        Faire défiler
      </p>

      <span className={styles.step} aria-hidden="true" />
    </section>
  );
}
