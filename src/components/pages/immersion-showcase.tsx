import { getImageProps } from "next/image";
import { Gamepad2, Rocket, Users } from "lucide-react";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./immersion-showcase.module.css";

const TAGS = [
  { icon: Gamepad2, label: "Rencontre" },
  { icon: Users, label: "Communauté" },
  { icon: Rocket, label: "Lancement" },
];

/** Mêmes seuils que « La Perspective » : les deux projets changent de composition ensemble. */
const ULTRA = "(min-width: 1921px) and (min-aspect-ratio: 1/1)";
const WIDE = "(min-width: 1024px) and (min-aspect-ratio: 1/1)";

/** Le « 02 », dans le repère de l'image : il passe derrière le bloc, le rocher et les appareils. */
function Monument({ id, box, shift, end = 1968, baseline = 530, className }: { id: string; box: string; shift: number; end?: number; baseline?: number; className: string }) {
  const [x, y, width, height] = box.split(" ").map(Number);
  return (
    <svg className={className} viewBox={box} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
        <rect x={x} y={y} width={width} height={height} fill="#fff" />
        <g transform={`translate(${shift} 210)`} fill="#000">
          <path d="M1300 -210L1532 -210L1530 0L1514 84L1540 82L1600 150L1562 330H1300Z" />
          <path d="M1692 458L1950 343L2033 478V774H1692Z" />
          <path d="M946 224Q946 214 962 214L1556 208Q1568 208 1567 222L1545 640H915Z" />
          <rect x="1518" y="312" width="178" height="358" rx="31" />
        </g>
      </mask>
      <text x={end + shift} y={baseline} textAnchor="end" mask={`url(#${id})`}>
        02
      </text>
    </svg>
  );
}

/**
 * « L'Immersion » : la mise en scène de MyPlayerTwo, en miroir d'Auprodio. Le
 * visuel (captures du vrai site projetées dans le décor) est composé par
 * design/composer-myplayertwo.cjs ; le numéro, les textes et le bouton restent
 * du HTML. L'application n'est pas encore disponible : rien ne le laisse entendre.
 */
export function ImmersionShowcase({ href }: { href: string }) {
  const common = {
    alt: "La page de lancement de MyPlayerTwo affichée sur un ordinateur portable et un smartphone, posés sur un socle de pierre.",
    quality: 88,
    sizes: "100vw",
  };
  const source = (name: string, width: number, height: number) =>
    getImageProps({ ...common, src: `/images/realisations/myplayertwo-immersion${name}.webp`, width, height }).props;
  const ultra = source("-ultra", 3840, 1228);
  const wide = source("", 2541, 1355);
  const tablet = source("-tablette", 1791, 1355);
  const phone = source("-mobile", 1075, 1075);

  return (
    <section id="myplayertwo" className={styles.showcase} aria-labelledby="myplayertwo-titre">
      <div className={styles.text}>
        <div className={styles.head} data-reveal="up">
          <p className={styles.kicker}>Projet sélectionné</p>
          <h2 id="myplayertwo-titre" className={styles.title}>
            MyPlayerTwo
          </h2>
          <p className={styles.subtitle}>L&apos;Immersion</p>
        </div>

        <div className={styles.body} data-reveal="up">
          <p className={styles.description}>
            Une landing page immersive pour une application de rencontre autour des passions geek, pensée pour fédérer une
            communauté avant son lancement.
          </p>
          <div className={styles.action}>
            <KeyLink href={href}>Voir l&apos;étude de projet</KeyLink>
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
          <source media={ULTRA} srcSet={ultra.srcSet} sizes="100vw" width={3840} height={1228} />
          <source media={WIDE} srcSet={wide.srcSet} sizes="100vw" width={2541} height={1355} />
          <source media="(min-width: 640px)" srcSet={tablet.srcSet} sizes="100vw" width={1791} height={1355} />
          <img {...phone} alt={common.alt} />
        </picture>
        <Monument id="mp2-devant-tablette" className={styles.monumentTablet} box="600 0 1433 1084" shift={0} />
        <Monument id="mp2-devant" className={styles.monument} box="0 0 2033 1084" shift={0} end={1900} baseline={420} />
        <Monument id="mp2-devant-ultra" className={styles.monumentUltra} box="0 0 3389 1084" shift={678} baseline={440} />
      </div>
      <span className={styles.entry} aria-hidden="true" />
      <span className={styles.step} aria-hidden="true" />
    </section>
  );
}
