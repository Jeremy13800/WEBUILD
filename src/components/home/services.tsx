import Link from "next/link";
import { services } from "@/data/studio/content";
import { Heading } from "@/components/home/heading";
import styles from "./services.module.css";

export function Services() {
  return (
    <section id="services" className="ds-section ds-section--white" aria-labelledby="services-titre">
      <div className="ds-wrap">
        <Heading
          id="services-titre"
          lines={["Du premier trait", "au suivi."]}
          intro={<p>Six prestations qui s&apos;emboîtent, de la conception au suivi.</p>}
        />

        <ul className={styles.list}>
          {services.map((service) => (
            <li key={service.title} className={styles.row} data-reveal="up">
              <h3 className="ds-h3">{service.title}</h3>
              <div className={styles.body}>
                <p>{service.text}</p>
                <ul>
                  {service.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>

        <p className={styles.more} data-reveal="up">
          <Link href="/offres" className="step-link">
            Voir les offres et les tarifs
          </Link>
        </p>
      </div>
    </section>
  );
}
