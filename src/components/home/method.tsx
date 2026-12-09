import { methodSteps } from "@/data/studio/content";
import { Heading } from "@/components/home/heading";
import styles from "./method.module.css";

/** Les six temps : un escalier dont chaque marche prépare la suivante. */
export function Method() {
  return (
    <section id="methode" className="ds-section ds-section--mineral" aria-labelledby="methode-titre">
      <div className="ds-wrap">
        <Heading
          id="methode-titre"
          lines={["Six marches,", "dans l'ordre."]}
          intro={<p>Chaque étape prépare la suivante, et vous êtes tenu informé de l&apos;avancée.</p>}
        />
        <ol className={styles.stairs}>
          {methodSteps.map((step, index) => (
            <li key={step.title} style={{ "--i": index, "--delay": `${index * 80}ms` } as React.CSSProperties} data-reveal="up">
              <div className={styles.step}>
                <span className={styles.number} aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
