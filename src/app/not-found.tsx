import Link from "next/link";
import { PageHero } from "@/components/pages/page-hero";
import { KeyLink } from "@/components/ui/key-cta";
import { ContactEmailLink } from "@/components/ui/contact-email-link";
import { Mark } from "@/components/brand/mark";
import styles from "@/components/pages/not-found.module.css";

export default function NotFound() {
  return (
    <>
      <PageHero
        kicker="Erreur 404"
        lines={["Cette page", "n'existe pas."]}
        intro={<p>Elle a été déplacée ou n&apos;a jamais existé. Reprenez depuis l&apos;accueil ou découvrez les projets.</p>}
      >
        <div className={styles.actions}>
          <KeyLink href="/">Retour à l&apos;accueil</KeyLink>
          <Link href="/realisations" className="step-link">
            Voir les réalisations <span aria-hidden="true">→</span>
          </Link>
        </div>
        <p className={styles.mail}>
          Ou écrivez-moi via <ContactEmailLink fallbackLabel="le formulaire de contact" />.
        </p>
      </PageHero>
      <section className={`ds-section ds-section--mineral ${styles.apart}`} aria-hidden="true" style={{ paddingTop: 0 }}>
        <div className="ds-wrap">
          <Mark className={styles.mark} gap="var(--mineral)" />
        </div>
      </section>
    </>
  );
}
