import type { FaqItem } from "@/types";
import styles from "./faq.module.css";

/** Questions en `<details>` natifs : accessibles au clavier, sans JavaScript. */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className={styles.list}>
      {items.map((item) => (
        <details key={item.question} className={styles.item}>
          <summary>
            <span>{item.question}</span>
            <i aria-hidden="true" />
          </summary>
          <div className={styles.panel}>
            <p>{item.answer}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
