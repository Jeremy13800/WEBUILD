import { Suspense } from "react";
import Image from "next/image";
import { siteConfig } from "@/data/site";
import { ContactForm } from "@/components/sections/contact-form";
import { ContactEmailLink } from "@/components/ui/contact-email-link";
import styles from "./contact.module.css";

/**
 * « La Connexion » : la section qui clôt l'accueil. Le formulaire, le même que
 * sur /contact, est présenté en version sombre ; la sculpture est un décor
 * (l'illustration, sans texte) dont les bords se fondent dans le graphite.
 */
export function Contact() {
  return (
    <section
      id="contact"
      className={`ds-section ds-section--graphite ${styles.section}`}
      aria-labelledby="contact-titre"
    >
      <div className={styles.stage}>
        <div className={styles.layout}>
          <div className={styles.intro}>
            <p className={styles.kicker} data-reveal="up">
              La Connexion
            </p>
            <h2 id="contact-titre" className={styles.title} data-reveal="up">
              <span>Et si nous construisions</span>
              <span>
                quelque chose <em>ensemble&nbsp;?</em>
              </span>
            </h2>
            <div className={styles.lead} data-reveal="up">
              <p>
                Une idée, un besoin, une ambition ? Donnons forme à votre projet
                et construisons une expérience digitale à la hauteur de vos
                objectifs.
              </p>
              {siteConfig.email.address && (
                <p>
                  <ContactEmailLink fallbackHref="#formulaire" />
                </p>
              )}
            </div>
          </div>

          <div id="formulaire" className={styles.panel} data-reveal="up">
            <span className={styles.glow} aria-hidden="true">
              <span />
            </span>
            <div className={styles.frame}>
              <span className={styles.accent} aria-hidden="true" />
              <div className={styles.fill}>
                <Suspense
                  fallback={
                    <p className={styles.loading}>Chargement du formulaire…</p>
                  }
                >
                  <ContactForm tone="dark" />
                </Suspense>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.scene} data-reveal="fade" aria-hidden="true">
          <Image
            src="/images/contact/contact-connexion.webp"
            alt=""
            width={1672}
            height={941}
            quality={92}
            sizes="(min-width: 1280px) 62vw, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
