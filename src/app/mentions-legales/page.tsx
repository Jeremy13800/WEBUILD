import type { Metadata } from "next";
import { canonicalFor } from "@/lib/seo";
import { siteConfig } from "@/data/site";
import { LegalPage } from "@/components/pages/legal-page";
import { ContactEmailLink } from "@/components/ui/contact-email-link";

export const metadata: Metadata = {
  alternates: canonicalFor("/mentions-legales"),
  title: "Mentions légales",
  robots: { index: false, follow: true },
};

/**
 * TODO(client) : forme juridique définitive, SIRET et adresse du siège à
 * intégrer dès qu'ils existent (remplacer le paragraphe "en cours de
 * finalisation" ci-dessous) — jamais inventés d'ici là, voir brief §8/§9.
 * Le reste (nom, hébergeur, propriété intellectuelle) est vérifiable dès
 * maintenant : Vercel est le vrai hébergeur de ce déploiement.
 */
export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
        <p>
          Certaines informations administratives (forme juridique, SIRET, adresse du siège) sont en cours de
          finalisation et seront complétées avant tout premier contrat signé.
        </p>

        <div>
          <div>
            <h2>Éditeur du site</h2>
            <p>
              {siteConfig.legalName}
              <br />
              {siteConfig.founder.name} — {siteConfig.founder.role}
              <br />
              {siteConfig.founder.location}
              <br />
              Forme juridique, SIRET et adresse du siège : en cours de finalisation.
              <br />
              Contact :{" "}
              <ContactEmailLink
                fallbackLabel="formulaire de contact"
              />
            </p>
          </div>

          <div>
            <h2>Directeur de la publication</h2>
            <p>{siteConfig.founder.name}</p>
          </div>

          <div>
            <h2>Hébergement</h2>
            <p>
              Vercel Inc.
              <br />
              340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis
              <br />
              <a href="https://vercel.com">
                vercel.com
              </a>
            </p>
          </div>

          <div>
            <h2>Propriété intellectuelle</h2>
            <p>
              L&apos;ensemble des contenus présents sur ce site (textes, visuels, logo) est protégé par le droit
              d&apos;auteur. Toute reproduction sans autorisation préalable est interdite.
            </p>
          </div>
        </div>
      </LegalPage>
  );
}
