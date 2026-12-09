import styles from "./page-hero.module.css";

/**
 * Ouverture commune des pages secondaires : fond graphite, titre révélé ligne
 * par ligne, et la coupe en marche qui l'assemble à la section suivante
 * (qui doit être de teinte minérale).
 */
export function PageHero({
  kicker,
  lines,
  intro,
  children,
  compact,
}: {
  kicker: string;
  lines: string[];
  intro?: React.ReactNode;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <section className={styles.hero} data-compact={compact || undefined} aria-labelledby="page-title">
      <div className={`ds-wrap ${styles.inner}`}>
        <p className={styles.kicker}>{kicker}</p>
        <h1 id="page-title" className={styles.title}>
          {lines.map((line) => (
            <span key={line}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        {intro && (
          <div className={`ds-lead ${styles.intro}`}>
            {intro}
          </div>
        )}
        {children && (
          <div className={styles.extra}>
            {children}
          </div>
        )}
      </div>
      <span className={styles.step} aria-hidden="true" />
    </section>
  );
}
