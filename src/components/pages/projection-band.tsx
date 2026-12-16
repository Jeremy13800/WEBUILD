import { getImageProps } from "next/image";
import { KeyLink } from "@/components/ui/key-cta";
import { brand } from "@/config/brand";
import styles from "./projection-band.module.css";

/**
 * « La Projection » : la conclusion de la page Réalisations. Le décor, composé
 * par design/composer-projection.cjs, reste à droite ; le propos et le bouton
 * sont du HTML. En dessous de 1024 px : le texte, puis la sculpture.
 */
export function ProjectionBand() {
  const common = { alt: "", quality: 86 };
  const { props: full } = getImageProps({ ...common, src: "/images/realisations/projection.webp", width: 1918, height: 970, sizes: "(min-width: 1024px) 80vw, 100vw" });
  const { props: phone } = getImageProps({ ...common, src: "/images/realisations/projection-mobile.webp", width: 1278, height: 970, sizes: "100vw" });

  return (
    <section id="projection" className={styles.band} aria-labelledby="projection-titre">
      {/* Le fil vert : seulement ici, là où l'on passe des projets au vôtre. */}
      <span className={styles.seam} aria-hidden="true">
        <i />
      </span>

      <div className={styles.copy} data-reveal="up">
        <p className={styles.kicker}>À votre tour</p>
        <h2 id="projection-titre" className={styles.title}>
          <span>Le prochain projet. </span>
          <em>C&apos;est le vôtre.</em>
        </h2>
        <p className={styles.lead}>
          Donnons forme à vos ambitions et construisons une expérience digitale à la hauteur de votre identité.
        </p>
        <div className={styles.action}>
          <KeyLink href="/contact">{brand.cta}</KeyLink>
        </div>
      </div>

      <div className={styles.scene} aria-hidden="true">
        <picture>
          <source media="(min-width: 640px)" srcSet={full.srcSet} sizes={full.sizes} width={1918} height={970} />
          <img {...phone} alt="" />
        </picture>
      </div>
    </section>
  );
}
