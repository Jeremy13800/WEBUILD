import styles from "./philosophy.module.css";

/** La complémentarité design / code : le seul endroit où l'assemblage est montré en grand. */
export function Philosophy() {
  return (
    <section id="philosophie" className="ds-section ds-section--graphite" aria-labelledby="philosophie-titre">
      <div className="ds-wrap">
        <h2 id="philosophie-titre" className={styles.statement}>
          <span data-reveal="lines">
            <span>
              <span>Un site se dessine </span>
            </span>
            <span>
              <span>et se construit </span>
            </span>
            <span>
              <span>
                <mark>d&apos;un même geste.</mark>
              </span>
            </span>
          </span>
        </h2>

        <div className={styles.joint}>
          <div className={styles.design} data-reveal="left">
            <h3 className="ds-h3">Le design</h3>
            <p>
              Il part de vous : votre métier, vos clients, ce que vous avez à montrer. Il décide de ce qui se voit en
              premier, et de la façon dont on vous reconnaît.
            </p>
          </div>
          <span className={styles.key} aria-hidden="true" />
          <div className={styles.code} data-reveal="right">
            <h3 className="ds-h3">Le code</h3>
            <p>
              Il donne corps à ces choix : des pages claires à parcourir, confortables sur chaque écran, que l&apos;on
              peut faire évoluer.
            </p>
          </div>
        </div>

        <p className={styles.closing} data-reveal="up">
          Penser les deux ensemble évite qu&apos;une bonne idée se perde entre la maquette et le site.
        </p>
      </div>
    </section>
  );
}
