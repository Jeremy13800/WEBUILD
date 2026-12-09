import type { Metadata } from "next";
import { Suspense } from "react";
import { canonicalFor } from "@/lib/seo";
import { siteConfig } from "@/data/site";
import { ContactForm } from "@/components/sections/contact-form";
import { ContactEmailLink } from "@/components/ui/contact-email-link";
import { PageHero } from "@/components/pages/page-hero";
import styles from "@/components/pages/contact-page.module.css";

export const metadata: Metadata = {
  alternates: canonicalFor("/contact"),
  title: "Contact",
  description:
    "Parlons de votre projet de site internet : quatre étapes courtes pour présenter votre activité et ce que vous attendez de votre site.",
};

const steps = [
  { title: "Vous envoyez votre demande", text: "Quatre étapes courtes : votre activité, votre projet, votre budget indicatif." },
  { title: "On échange", text: "Par téléphone ou par écrit, pour bien comprendre ce que vous attendez." },
  { title: "Vous recevez une proposition claire", text: "Sans engagement : vous restez libre de vos décisions." },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        kicker="Contact"
        lines={["Parlons de", "votre projet."]}
        intro={
          <>
            <p>Présentez votre activité et ce que vous attendez de votre site. Je prends le temps de la comprendre avant toute proposition.</p>
            {siteConfig.email.address && (
              <p>
                <ContactEmailLink fallbackHref="#formulaire" />
              </p>
            )}
          </>
        }
      />

      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }} aria-label="Formulaire de contact">
        <div className={`ds-wrap ${styles.layout}`}>
          <ol className={styles.steps} data-reveal="up">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h2 className="ds-h3">{s.title}</h2>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>

          <div id="formulaire" className={styles.panel} data-reveal="up" style={{ "--delay": "120ms" } as React.CSSProperties}>
            <Suspense fallback={<p className={styles.loading}>Chargement du formulaire…</p>}>
              <ContactForm />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
