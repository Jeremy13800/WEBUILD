import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { PageHero } from "@/components/pages/page-hero";
import { Pricing } from "@/components/pages/pricing";
import { Faq } from "@/components/pages/faq";
import { CtaBand } from "@/components/pages/cta-band";
import { KeyLink } from "@/components/ui/key-cta";
import { faqItems } from "@/data/faq";

export const metadata: Metadata = {
  alternates: canonicalFor("/offres"),
  title: "Offres & tarifs",
  description:
    "Trois offres simples pour créer le site internet de votre activité : Essentiel, Business, Premium. Sans jargon, sans surprise.",
};

const pricingFaq = faqItems.filter((f) =>
  ["Combien coûte", "Comment se passe le paiement", "Le site m'appartient"].some((k) => f.question.includes(k)),
);

export default function OffresPage() {
  return (
    <>
      <PageHero
        kicker="Offres et tarifs"
        lines={["Trois offres,", "des tarifs clairs."]}
        intro={
          <p>
            Trois formules simples à comprendre, pour les professionnels de tous secteurs. Chacune est décrite avec ce
            qu&apos;elle apporte concrètement à votre activité.
          </p>
        }
      />

      <section className="ds-section ds-section--mineral" style={{ paddingBlock: "0 clamp(3rem, 6vw, 5rem)" }} aria-label="Les offres">
        <div className="ds-wrap">
          <Pricing />
          <div
            data-reveal="up"
            style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1.25rem 2rem", marginTop: "var(--space-block)", paddingTop: "1.75rem", borderTop: "1px solid var(--line)" }}
          >
            <p className="ds-lead" style={{ maxWidth: "36rem" }}>
              Pas sûr de ce qu&apos;il vous faut ? Personnalisez votre identité, explorez des directions artistiques et visualisez une première projection de votre site.
            </p>
            <KeyLink href="/simulateur">Imaginez votre site</KeyLink>
          </div>
        </div>
      </section>

      {pricingFaq.length > 0 && (
        <section className="ds-section ds-section--white" aria-labelledby="faq-tarifs">
          <div className="ds-wrap">
            <div className="ds-head">
              <h2 id="faq-tarifs" className="ds-h2" data-reveal="lines">
                <span>
                  <span>Avant de </span>
                </span>
                <span>
                  <span>vous décider. </span>
                </span>
              </h2>
            </div>
            <div data-reveal="up">
              <Faq items={pricingFaq} />
            </div>
          </div>
        </section>
      )}

      <CtaBand text="Un échange pour comprendre votre activité, puis une proposition claire." />
    </>
  );
}
