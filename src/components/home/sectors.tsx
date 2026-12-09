import Link from "next/link";
import { sectors } from "@/data/studio/content";
import { Heading } from "@/components/home/heading";
import styles from "./sectors.module.css";

export function Sectors() {
  return (
    <section id="secteurs" className="ds-section ds-section--graphite" aria-labelledby="secteurs-titre">
      <div className="ds-wrap">
        <Heading
          id="secteurs-titre"
          lines={["Votre métier", "donne la forme."]}
          intro={<p>Le studio s&apos;adresse à des activités très différentes. À chacune ses priorités.</p>}
        />
        <ul className={styles.list}>
          {sectors.map((sector, index) => (
            <li key={sector.name} data-reveal="up" style={{ "--delay": `${(index % 2) * 90}ms` } as React.CSSProperties}>
              <p className={styles.name}>{sector.name}</p>
              <p className={styles.need}>{sector.need}</p>
            </li>
          ))}
        </ul>
        <p className={styles.other} data-reveal="up">
          <span>Votre activité n&apos;est pas dans la liste ?</span>{" "}
          <Link href="#contact" className="step-link">
            Parlons-en
          </Link>
        </p>
      </div>
    </section>
  );
}
