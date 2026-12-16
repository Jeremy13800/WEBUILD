import { getImageProps } from "next/image";
import { Heart, Leaf, Scissors } from "lucide-react";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./material-showcase.module.css";

const TAGS = [
  { icon: Scissors, label: "Artisanat" },
  { icon: Leaf, label: "Créations" },
  { icon: Heart, label: "Fait main" },
];

/** Mêmes seuils que les deux autres projets : ils changent de composition ensemble. */
const ULTRA = "(min-width: 1921px) and (min-aspect-ratio: 1/1)";

/** Le « 03 », dans le repère de l'image : il passe derrière la dalle et le portable. */
function Monument({ id, width, shift, box = `0 0 ${width} 1021`, className }: { id: string; width: number; shift: number; box?: string; className: string }) {
  return (
    <svg className={className} viewBox={box} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height="1021">
        <rect width={width} height="1021" fill="#fff" />
        <g transform={`translate(${shift} 0)`} fill="#000">
          <path d="M387 280L445 135L695 40L870 40L880 300H600Z" />
          <path d="M227 295Q227 280 245 281L785 300Q799 301 800 318L808 660H250Z" />
        </g>
      </mask>
      <text x={62 + shift} y="345" mask={`url(#${id})`}>
        03
      </text>
    </svg>
  );
}

/**
 * « La Matière » : la mise en scène de Myzis & Compagnie, organisée comme
 * « La Perspective ». Le visuel (captures du vrai site projetées dans le décor)
 * est composé par design/composer-myzis.cjs ; le numéro, les textes et le bouton
 * restent du HTML. Le site présente des créations : les commandes passent par un
 * contact avec la créatrice, pas par une boutique.
 */
export function MaterialShowcase({ href }: { href: string }) {
  const common = {
    alt: "Le site de Myzis & Compagnie affiché sur un ordinateur portable et un smartphone, posés sur un socle de travertin.",
    quality: 88,
    sizes: "100vw",
  };
  const source = (name: string, width: number, height: number) =>
    getImageProps({ ...common, src: `/images/realisations/myzis-matiere${name}.webp`, width, height }).props;
  const ultra = source("-ultra", 3840, 1374);
  const wide = source("", 2568, 1532);
  const tablet = source("-tablette", 1920, 1350);
  const phone = source("-mobile", 1245, 1187);

  return (
    <section id="myzis" className={styles.showcase} aria-labelledby="myzis-titre">
      <div className={styles.text}>
        <div className={styles.head} data-reveal="up">
          <p className={styles.kicker}>Projet sélectionné</p>
          <h2 id="myzis-titre" className={styles.title}>
            Myzis &amp; <br />
            Compagnie
          </h2>
          <p className={styles.subtitle}>La Matière</p>
        </div>

        <div className={styles.body} data-reveal="up">
          <p className={styles.description}>
            Un site vitrine chaleureux et authentique, conçu pour valoriser des créations artisanales au crochet et en
            couture, entièrement réalisées à la main, et faciliter la prise de contact avec leur créatrice.
          </p>
          <div className={styles.action}>
            <KeyLink href={href} ink>
              Voir l&apos;étude de projet
            </KeyLink>
          </div>
          <ul className={styles.tags}>
            {TAGS.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.visual}>
        <picture>
          <source media={ULTRA} srcSet={ultra.srcSet} sizes="100vw" width={3840} height={1374} />
          <source media="(min-width: 1024px) and (min-aspect-ratio: 1/1)" srcSet={wide.srcSet} sizes="100vw" width={2568} height={1532} />
          <source media="(min-width: 640px)" srcSet={tablet.srcSet} sizes="100vw" width={1920} height={1350} />
          <img {...phone} alt={common.alt} />
        </picture>
        <Monument id="mz-devant-tablette" width={1712} shift={0} box="60 60 1280 900" className={styles.monumentTablet} />
        <Monument id="mz-devant" width={1712} shift={0} className={styles.monument} />
        <Monument id="mz-devant-ultra" width={2854} shift={571} className={styles.monumentUltra} />
      </div>
      <span className={styles.step} aria-hidden="true" />
    </section>
  );
}
