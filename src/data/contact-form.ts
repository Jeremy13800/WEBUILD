import { pricingTiers } from "@/data/pricing";

/**
 * Choix proposés par les formulaires — source unique partagée entre
 * l'affichage et la validation serveur, qui refuse toute valeur absente de
 * ces listes. Modifier une liste ici suffit.
 */

/* ---------- Formulaire de contact (trois étapes) ---------- */

export const prestationOptions = [
  "Création d'un site internet",
  "Refonte d'un site existant",
  "Design UX/UI",
  "Développement sur mesure",
  "Performance et référencement",
  "Hébergement et maintenance",
  "Autre besoin / Je ne sais pas encore",
] as const;

/** Ordres de grandeur pour orienter l'échange : ce ne sont pas des tarifs. */
export const contactBudgetOptions = [
  "Moins de 1 000 €",
  "De 1 000 à moins de 2 500 €",
  "De 2 500 à moins de 5 000 €",
  "De 5 000 à 10 000 €",
  "Plus de 10 000 €",
  "À définir ensemble",
] as const;

export const contactDelaiOptions = [
  "Dès que possible",
  "Dans le mois",
  "Dans les 1 à 3 mois",
  "Dans les 3 à 6 mois",
  "Aucun délai particulier",
] as const;

/* ---------- Offres (page Offres → formulaire) ---------- */

export function offerLabel(tier: { name: string; fromPrice: number }) {
  return `${tier.name} — à partir de ${tier.fromPrice} € TTC`;
}

/** `?offre=essentiel` : identifiants acceptés. */
export const offerOptions = pricingTiers.map((tier) => tier.slug);

/* ---------- Demande de devis du simulateur ---------- */

export const budgetOptions = pricingTiers.map(offerLabel).concat("Je ne sais pas encore");

export const delaiOptions = ["Dès que possible", "Dans le mois", "Dans les 3 mois", "Pas de délai précis"];
