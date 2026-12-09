import { PageHero } from "./page-hero";
import styles from "./legal-page.module.css";

/** Habillage commun des pages juridiques : seul le style change, jamais le contenu. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <PageHero kicker="Informations légales" lines={[title]} compact />
      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }}>
        <div className={`ds-wrap ${styles.doc}`}>{children}</div>
      </section>
    </>
  );
}
