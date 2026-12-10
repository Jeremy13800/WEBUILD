import { getImageProps } from "next/image";
import { Code, Layers, Rocket, Target } from "lucide-react";
import { methodSteps } from "@/data/studio/content";
import styles from "./construction.module.css";

const ICONS = [Target, Layers, Code, Rocket];

/** Point de bascule entre le panorama et les visuels individuels (voir le CSS). */
const WIDE = "(min-width: 1024px)";
const NARROW = "(max-width: 1023px)";
/** Pixel transparent : hors de sa plage, une image ne télécharge rien. */
const NONE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** Image optimisée, demandée seulement dans la plage d'écran indiquée. */
function Visual({ media, name, width, height, alt, sizes, quality = 85 }: { media: string; name: string; width: number; height: number; alt: string; sizes: string; quality?: number }) {
  const { props } = getImageProps({ src: `/images/methode/${name}.webp`, width, height, alt, sizes, quality });
  return (
    <picture>
      <source media={media} srcSet={props.srcSet} sizes={props.sizes} />
      <img src={NONE} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
    </picture>
  );
}

const two = (n: number) => String(n).padStart(2, "0");
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

/**
 * « La Construction » : la méthode comme un édifice qui s'élève. Grand écran :
 * le panorama, et chaque étape calée sur sa sculpture. En dessous : un parcours
 * avec un visuel par étape. Tout est visible sans interaction.
 */
export function Construction() {
  return (
    <section id="methode" className={`ds-section ds-section--mineral ${styles.section}`} aria-labelledby="methode-titre">
      <div className={`ds-wrap ${styles.head}`}>
        <div data-reveal="up">
          <p className={styles.kicker}>Notre méthode</p>
          <h2 id="methode-titre" className={styles.title}>
            <span>De l&apos;idée. </span>
            <span>
              À la <em>réalité.</em>
            </span>
          </h2>
        </div>
        <p className={styles.intro} data-reveal="up" style={delay(120)}>
          Une méthode claire, quatre étapes essentielles. Nous construisons votre projet ensemble, avec transparence et
          exigence, du premier échange à la mise en ligne.
        </p>
      </div>

      <div className={styles.work}>
        <div className={styles.panorama}>
          <div className={styles.scene}>
            <Visual
              media={WIDE}
              name="methode-panorama-etendu"
              width={2173}
              height={1324}
              sizes="100vw"
              quality={92}
              alt="Quatre sculptures de béton de plus en plus abouties, de gauche à droite, reliées par une ligne lumineuse"
            />
          </div>
          {methodSteps.map((step, index) => (
            <span key={step.title} className={styles.marker} data-step={index + 1} aria-hidden="true">
              {two(index + 1)}
            </span>
          ))}
        </div>

        <ol className={styles.steps}>
          {methodSteps.map((step, index) => {
            const Icon = ICONS[index];
            return (
              <li key={step.title} className={styles.step} data-reveal="up" style={delay(index * 90)}>
                <h3 className={styles.name}>
                  <Icon className={styles.icon} size={36} strokeWidth={1.7} aria-hidden="true" />
                  <span className={styles.number} aria-hidden="true">
                    {two(index + 1)}
                  </span>
                  <span className="sr-only">Étape {index + 1} : </span>
                  {step.title}
                </h3>
                <div className={styles.figure}>
                  <Visual media={NARROW} sizes="(min-width: 640px) 46vw, 90vw" {...step.image} />
                </div>
                <p className={styles.text}>{step.text}</p>
                <ul className={styles.keywords}>
                  {step.keywords.map((keyword) => (
                    <li key={keyword}>{keyword}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
