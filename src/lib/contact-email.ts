/**
 * Mise en forme du contenu du formulaire de contact en texte brut, pour
 * l'email envoyé par la route API (src/app/api/contact/route.ts).
 */
import { offerLabel } from "@/data/contact-form";
import { pricingTiers } from "@/data/pricing";
import { configurationEmailLines } from "@/features/simulator/utils/quote-email";
import type { QuoteRequest } from "@/features/simulator/types";

export type ContactSimulation = Pick<QuoteRequest, "configuration" | "media">;

export type ContactFormFields = {
  prestations: string[];
  description: string;
  secteur: string;
  siteActuel: string;
  budget: string;
  delai: string;
  offre: string;
  nom: string;
  entreprise: string;
  email: string;
  telephone: string;
};

export function contactEmailSubject(form: Pick<ContactFormFields, "nom" | "entreprise">) {
  return `Nouveau projet — ${form.entreprise || form.nom}`;
}

export function contactEmailBody(form: ContactFormFields, simulation?: ContactSimulation) {
  const tier = pricingTiers.find((t) => t.slug === form.offre);
  // Les lignes vides voulues sont des "" ; les champs non renseignés valent `false`.
  const contact = [
    `Nom : ${form.nom}`,
    form.entreprise && `Entreprise : ${form.entreprise}`,
    `E-mail : ${form.email}`,
    form.telephone && `Téléphone : ${form.telephone}`,
  ];
  const projet = [
    `Prestation : ${form.prestations.join(", ")}`,
    form.secteur && `Secteur d'activité : ${form.secteur}`,
    form.siteActuel && `Site actuel : ${form.siteActuel}`,
    form.budget && `Budget envisagé : ${form.budget}`,
    form.delai && `Délai souhaité : ${form.delai}`,
    tier && `Offre consultée : ${offerLabel(tier)}`,
  ];
  return [
    contact.filter(Boolean).join("\n"),
    projet.filter(Boolean).join("\n"),
    `Description du projet :\n${form.description}`,
    simulation &&
      ["Configuration jointe depuis le simulateur :", "", ...configurationEmailLines(simulation.configuration, simulation.media)]
        .join("\n")
        .trim(),
  ]
    .filter(Boolean)
    .join("\n\n");
}
