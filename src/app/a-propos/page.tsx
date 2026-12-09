import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { siteConfig } from "@/data/site";
import { brand } from "@/config/brand";
import { sectors } from "@/data/studio/content";
import { Mark } from "@/components/brand/mark";
import { PageHero } from "@/components/pages/page-hero";
import { CtaBand } from "@/components/pages/cta-band";
import styles from "@/components/pages/studio.module.css";

export const metadata: Metadata = {
  alternates: canonicalFor("/a-propos"),
  title: "À propos",
  description: `${brand.description} Un interlocuteur unique, du premier échange à la mise en ligne.`,
};

const values = [
  {
    title: "Le design et le code, ensemble",
    text: "Concevoir et développer avec la même personne évite qu'une bonne idée se perde entre la maquette et le site.",
  },
  {
    title: "Un interlocuteur, du début à la fin",
    text: "Pas d'équipe changeante ni de chef de projet intermédiaire : vous échangez directement avec la personne qui construit votre site.",
  },
  {
    title: "La clarté avant tout",
    text: "Pas de jargon technique, pas de jargon marketing. Des explications simples, des choix expliqués, et un projet que vous comprenez à chaque étape.",
  },
  {
    title: "Des sites réellement utiles",
    text: "Chaque décision de design est prise en pensant à vos futurs visiteurs : qu'ils comprennent vite ce que vous faites et sachent comment vous joindre.",
  },
];

export default function AProposPage() {
  const { name } = siteConfig.founder;

  return (
    <>
      <PageHero
        kicker="À propos"
        lines={["Le web, avec le même soin", "que votre activité."]}
        intro={
          <>
            <p>{brand.intro}</p>
            <p>Des sites clairs, modernes et efficaces, sans jargon ni complexité inutile.</p>
          </>
        }
      />

      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }} aria-labelledby="facon">
        <div className="ds-wrap">
          <div className="ds-head">
            <h2 id="facon" className="ds-h2" data-reveal="lines">
              <span>
                <span>Ma façon </span>
              </span>
              <span>
                <span>de travailler. </span>
              </span>
            </h2>
          </div>
          <ol className={styles.values}>
            {values.map((v, i) => (
              <li key={v.title} data-reveal="up">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="ds-h3">{v.title}</h3>
                <p>{v.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ds-section ds-section--graphite" aria-labelledby="derriere">
        <div className={`ds-wrap ${styles.person}`}>
          <div data-reveal="mask">
            <div className="ds-curtain">
              <div className={styles.plate}>
                <Mark className={styles.mark} gap="var(--graphite-2)" />
                <p aria-hidden="true">
                  {name}
                  <span>{siteConfig.address.city}</span>
                </p>
              </div>
            </div>
          </div>
          <div className={styles.bio}>
            <h2 id="derriere" className="ds-h2" data-reveal="lines">
              <span>
                <span>Derrière </span>
              </span>
              <span>
                <span>le studio. </span>
              </span>
            </h2>
            <div data-reveal="up" className={styles.text}>
              <p>
                Je m&apos;appelle {name}, développeur web basé à {siteConfig.address.city}, et j&apos;ai fondé le studio
                pour proposer des sites professionnels sans passer par une agence impersonnelle.
              </p>
              <p>
                Du premier échange à la mise en ligne, vous échangez directement avec moi. Je conçois le site,
                j&apos;intègre vos contenus et je reste votre interlocuteur pour la suite.
              </p>
              <p className={styles.sign}>
                {name}, fondateur
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="ds-section ds-section--white" aria-labelledby="pour-qui" style={{ paddingBlock: "clamp(3.5rem, 7vw, 6rem)" }}>
        <div className="ds-wrap">
          <h2 id="pour-qui" className="ds-h3" data-reveal="up">
            Pour les professionnels de tous secteurs.
          </h2>
          <ul className={styles.sectors} data-reveal="up" style={{ "--delay": "100ms" } as React.CSSProperties}>
            {sectors.map((s) => (
              <li key={s.name}>{s.name}</li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand text="Envie d'échanger sur votre projet ?" />
    </>
  );
}
