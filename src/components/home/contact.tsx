import { Suspense } from "react";
import { siteConfig } from "@/data/site";
import { ContactForm } from "@/components/sections/contact-form";
import { ContactEmailLink } from "@/components/ui/contact-email-link";
import styles from "./contact.module.css";

export function Contact() {
  return (
    <section id="contact" className="ds-section ds-section--key" aria-labelledby="contact-titre">
      <div className={`ds-wrap ${styles.layout}`}>
        <div className={styles.intro}>
          <h2 id="contact-titre" className={styles.title} data-reveal="lines">
            <span>
              <span>Parlons de </span>
            </span>
            <span>
              <span>votre projet. </span>
            </span>
          </h2>
          <div data-reveal="up" className={styles.lead}>
            <p>Quatre étapes courtes pour présenter votre activité et ce que vous attendez de votre site.</p>
            {siteConfig.email.address && (
              <p>
                <ContactEmailLink fallbackHref="#formulaire" />
              </p>
            )}
          </div>
        </div>

        <div id="formulaire" className={styles.panel} data-reveal="up">
          <Suspense fallback={<p className={styles.loading}>Chargement du formulaire…</p>}>
            <ContactForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
