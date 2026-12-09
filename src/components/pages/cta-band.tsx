import { brand } from "@/config/brand";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./cta-band.module.css";

/** Fermeture commune : fond acide, une phrase, la clef. */
export function CtaBand({ title = ["Parlons de", "votre projet."], text }: { title?: string[]; text?: string }) {
  return (
    <section className={`ds-section ds-section--key ${styles.band}`} aria-labelledby="band-title">
      <div className={`ds-wrap ${styles.layout}`}>
        <h2 id="band-title" className={styles.title} data-reveal="lines">
          {title.map((line) => (
            <span key={line}>
              <span>{line} </span>
            </span>
          ))}
        </h2>
        <div className={styles.side} data-reveal="up" style={{ "--delay": "140ms" } as React.CSSProperties}>
          {text && <p>{text}</p>}
          <KeyLink href="/contact">{brand.cta}</KeyLink>
        </div>
      </div>
    </section>
  );
}
