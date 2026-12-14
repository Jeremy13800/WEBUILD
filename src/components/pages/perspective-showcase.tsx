import { getImageProps } from "next/image";
import { Clapperboard, Drone, Video } from "lucide-react";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./perspective-showcase.module.css";

const TAGS = [
  { icon: Video, label: "Vidéo" },
  { icon: Drone, label: "Drone" },
  { icon: Clapperboard, label: "Production" },
];

/** Composition horizontale : même seuil que le hero de la page. */
const WIDE = "(min-width: 1024px) and (min-aspect-ratio: 1/1)";

/** Très grand écran : la composition cesse de grandir, le décor s'étend de chaque côté. */
const ULTRA = "(min-width: 1921px) and (min-aspect-ratio: 1/1)";

/** Le « 01 », dans le repère de l'image : il passe derrière le portable et la dalle. */
function Monument({ id, width, shift, x, y = 548, className }: { id: string; width: number; shift: number; x: number; y?: number; className: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${width} 1111`} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height="1111">
        <rect width={width} height="1111" fill="#fff" />
        <g transform={`translate(${shift} 0)`} fill="#000">
          <path d="M191 418Q191 400 209 401L828 423Q845 424 846 442L858 900H190Z" />
          <path d="M427 410L462 295L975 99L930 420Z" />
        </g>
      </mask>
      <text x={x} y={y} mask={`url(#${id})`}>
        01
      </text>
    </svg>
  );
}

/**
 * « La Perspective » : la mise en scène d'Auprodio sur la page Réalisations.
 * Le visuel (captures du vrai site projetées dans le décor) est composé par
 * design/composer-auprodio.cjs ; le numéro, les textes et le bouton restent du
 * HTML. Grand écran : le texte sur le mur, à droite. En dessous : identification,
 * visuel, puis description et bouton.
 */
export function PerspectiveShowcase({ href }: { href: string }) {
  const common = {
    alt: "Le site d'Auprodio affiché sur un ordinateur portable et un smartphone, posés sur un socle de pierre.",
    quality: 88,
    sizes: "100vw",
  };
  const {
    props: { srcSet: full },
  } = getImageProps({ ...common, src: "/images/realisations/auprodio-perspective.webp", width: 2507, height: 1667 });
  const {
    props: { srcSet: large },
  } = getImageProps({ ...common, src: "/images/realisations/auprodio-perspective-large.webp", width: 2942, height: 1667 });
  const {
    props: { srcSet: ultra },
  } = getImageProps({ ...common, src: "/images/realisations/auprodio-perspective-ultra.webp", width: 3840, height: 1306 });
  const { props: phone } = getImageProps({
    ...common,
    src: "/images/realisations/auprodio-perspective-mobile.webp",
    width: 1455,
    height: 1515,
  });

  return (
    <section id="auprodio" className={styles.showcase} aria-labelledby="auprodio-titre">
      <div className={styles.text}>
        <div className={styles.head} data-reveal="up">
          <p className={styles.kicker}>Projet sélectionné</p>
          <h2 id="auprodio-titre" className={styles.title}>
            Auprodio
          </h2>
          <p className={styles.subtitle}>La Perspective</p>
        </div>

        <div className={styles.body} data-reveal="up">
          <p className={styles.description}>
            Un site vitrine immersif au service de l&apos;image et de la narration, conçu pour valoriser les productions
            audiovisuelles d&apos;Auprodio et faciliter la prise de contact.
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
          <source media={ULTRA} srcSet={ultra} sizes="100vw" width={3840} height={1306} />
          <source media={WIDE} srcSet={large} sizes="100vw" width={2942} height={1667} />
          <source media="(min-width: 640px)" srcSet={full} sizes="100vw" width={2507} height={1667} />
          <img {...phone} alt={common.alt} />
        </picture>
        <Monument id="auprodio-devant" className={styles.monument} width={1671} shift={0} x={30} />
        <Monument id="auprodio-devant-large" className={styles.monumentWide} width={1961} shift={0} x={86} />
        {/* Plus haut et un peu à gauche, pour se dégager du portable et de la dalle. */}
        <Monument id="auprodio-devant-ultra" className={styles.monumentUltra} width={3267} shift={653} x={673} y={478} />
        <span className={styles.step} aria-hidden="true" />
      </div>
    </section>
  );
}
