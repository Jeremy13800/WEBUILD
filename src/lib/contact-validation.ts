import { contactBudgetOptions, contactDelaiOptions, offerOptions, prestationOptions } from "@/data/contact-form";
import type { ContactFormFields } from "@/lib/contact-email";
import { isValidEmail, isValidPhone, normalizeWebsite } from "@/lib/contact-formats";

export { isValidEmail, isValidPhone, normalizeWebsite };

/**
 * Règles des champs du formulaire de contact, partagées : le serveur les
 * applique (lib/contact-payload.ts, source de vérité) et le formulaire s'en
 * sert pour prévenir la personne avant l'envoi.
 */

/** Nom du champ piège (honeypot), invisible pour les visiteurs. */
export const HONEYPOT_FIELD = "website";

/** Champs texte ; `prestations` (liste) est validé à part. */
export type ContactTextField = Exclude<keyof ContactFormFields, "prestations">;
export type ContactField = keyof ContactFormFields;
/** Champs pouvant être signalés invalides, configuration jointe comprise. */
export type ContactInvalidField = ContactField | "simulation";

type FieldRule = {
  label: string;
  max: number;
  min?: number;
  required?: boolean;
  multiline?: boolean;
  options?: readonly string[];
  format?: (value: string) => boolean;
};

export const contactFieldRules: Record<ContactTextField, FieldRule> = {
  description: { label: "Votre projet", min: 10, max: 3000, required: true, multiline: true },
  secteur: { label: "Secteur d'activité", max: 120 },
  siteActuel: { label: "Site actuel", max: 200, format: (value) => normalizeWebsite(value) !== null },
  budget: { label: "Budget envisagé", max: 60, options: contactBudgetOptions },
  delai: { label: "Délai souhaité", max: 60, options: contactDelaiOptions },
  offre: { label: "Offre", max: 30, options: offerOptions },
  nom: { label: "Nom complet", min: 2, max: 100, required: true },
  entreprise: { label: "Entreprise", max: 120 },
  email: { label: "Adresse e-mail", max: 254, required: true, format: isValidEmail },
  telephone: { label: "Téléphone", max: 30, format: isValidPhone },
};

// Caractères de contrôle interdits partout ; retours à la ligne et
// tabulations tolérés uniquement dans les champs multilignes.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LINE_BREAKS = /[\r\n\t]/;

/** Erreur d'un champ déjà normalisé (trim), ou `null` s'il est valide. Une valeur vide n'est jamais en erreur ici. */
export function fieldError(field: ContactTextField, value: string): string | null {
  if (!value) return null;
  const rule = contactFieldRules[field];
  if (value.length > rule.max) return `${rule.label} : ${rule.max} caractères maximum.`;
  if (rule.min && value.length < rule.min) return `${rule.label} : ${rule.min} caractères minimum.`;
  if (CONTROL_CHARS.test(value) || (!rule.multiline && LINE_BREAKS.test(value))) {
    return `${rule.label} : caractères non autorisés.`;
  }
  if (rule.options && !rule.options.includes(value)) return `${rule.label} : choix non reconnu.`;
  if (rule.format && !rule.format(value)) return `${rule.label} : format invalide.`;
  return null;
}

/** Messages des champs obligatoires laissés vides (formulaire et serveur). */
export const REQUIRED_MESSAGES = {
  prestations: "Choisissez au moins un type de prestation.",
  description: "Décrivez votre projet en quelques mots.",
  nom: "Indiquez votre nom.",
  email: "Indiquez votre adresse e-mail.",
} as const;

/** Erreur d'un champ du formulaire, champs obligatoires compris. */
export function contactError(field: ContactField, value: string | readonly string[]): string | null {
  if (field === "prestations") {
    const list = typeof value === "string" ? [] : value;
    if (list.length === 0) return REQUIRED_MESSAGES.prestations;
    const known: readonly string[] = prestationOptions;
    return list.every((item) => known.includes(item)) ? null : "Type de prestation : choix non reconnu.";
  }
  const trimmed = String(value).trim();
  if (!trimmed && contactFieldRules[field].required) return REQUIRED_MESSAGES[field as keyof typeof REQUIRED_MESSAGES];
  return fieldError(field, trimmed);
}
