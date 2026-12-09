import { siteConfig } from "@/data/site";
import { Mark } from "@/components/brand/mark";
import styles from "./about.module.css";

/**
 * Uniquement des faits établis : nom, métier, ville, interlocuteur unique.
 * Aucune équipe, durée d'expérience ni compétence supposée. L'emplacement
 * graphique attend un portrait réel.
 */
export function About() {
  const { name } = siteConfig.founder;

  return (
    <section id="studio" className="ds-section ds-section--mineral" aria-labelledby="studio-titre">
      <div className={`ds-wrap ${styles.layout}`}>
        <div data-reveal="mask">
          <div className="ds-curtain">
            <div className={styles.plate}>
              <Mark className={styles.mark} gap="var(--white)" />
              <p aria-hidden="true">
                {name}
                <span>{siteConfig.address.city}</span>
              </p>
            </div>
          </div>
        </div>

        <div className={styles.text}>
          <h2 id="studio-titre" className="ds-h2" data-reveal="lines">
            <span>
              <span>Un studio, </span>
            </span>
            <span>
              <span>une personne. </span>
            </span>
          </h2>
          <div className={styles.body} data-reveal="up">
            <p>
              Je m&apos;appelle {name}, développeur web basé à {siteConfig.address.city}, et j&apos;ai fondé le studio.
            </p>
            <p>
              Du premier échange à la mise en ligne, vous échangez directement avec moi : je conçois le site,
              j&apos;intègre vos contenus et je reste votre interlocuteur pour la suite.
            </p>
            <p className={styles.signature}>
              <span aria-hidden="true" />
              {name}, fondateur
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
