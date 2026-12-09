import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { siteConfig } from "@/data/site";
import { LegalPage } from "@/components/pages/legal-page";
import { ContactEmailLink } from "@/components/ui/contact-email-link";

export const metadata: Metadata = {
  alternates: canonicalFor("/politique-de-confidentialite"),
  title: "Politique de confidentialité",
  robots: { index: false, follow: true },
};

/**
 * TODO(client) : à faire relire par un professionnel avant mise en ligne
 * si un traitement de données personnelles significatif est mis en place
 * (ex. envoi à un CRM, newsletter). En l'état, seul le formulaire de
 * contact (envoi d'un email) est concerné.
 */
export default function PolitiqueConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité">

        <div>
          <div>
            <h2>Données collectées</h2>
            <p>
              Le formulaire de contact de ce site vous demande votre nom, votre entreprise, vos coordonnées
              (téléphone et/ou email) ainsi que des informations sur votre projet. Ces informations sont
              transmises directement par email à {siteConfig.legalName} et ne sont stockées sur aucun serveur
              tiers.
            </p>
          </div>

          <div>
            <h2>Utilisation des données</h2>
            <p>
              Ces informations sont utilisées uniquement pour répondre à votre demande de projet. Elles ne sont
              ni revendues, ni transmises à des tiers à des fins commerciales.
            </p>
          </div>

          <div>
            <h2>Vos droits</h2>
            <p>
              Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez d&apos;un
              droit d&apos;accès, de rectification et de suppression des données vous concernant. Pour l&apos;exercer,
              contactez-nous via{" "}
              <ContactEmailLink
                fallbackLabel="le formulaire de contact"
              />
              .
            </p>
          </div>

          <div>
            <h2>Cookies</h2>
            {/* TODO(client) : mettre à jour ce paragraphe si un outil d'analytics
                (Google Analytics, Plausible…) est ajouté un jour — un bandeau de
                consentement sera alors nécessaire. Vrai et complet tel quel tant
                qu'aucun outil de suivi n'est en place. */}
            <p>Ce site n&apos;utilise actuellement aucun cookie de suivi ou de mesure d&apos;audience.</p>
          </div>
        </div>
      </LegalPage>
  );
}
