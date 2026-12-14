/**
 * Validation d'une requête du formulaire de contact — côté serveur uniquement
 * (elle embarque le schéma de configuration du simulateur).
 */
import { prestationOptions } from "@/data/contact-form";
import { validateConfiguration } from "@/features/simulator/schemas/configuration";
import { mediaSummary } from "@/features/simulator/schemas/quote";
import type { ContactFormFields, ContactSimulation } from "@/lib/contact-email";
import {
  HONEYPOT_FIELD,
  contactError,
  contactFieldRules,
  normalizeWebsite,
  type ContactInvalidField,
  type ContactTextField,
} from "@/lib/contact-validation";

/** Taille maximale du corps JSON (octets) : une configuration du simulateur peut y être jointe. */
export const MAX_BODY_BYTES = 24_000;

/** En dessous de ce délai (ms) entre l'affichage et l'envoi, ce n'est pas un humain qui a rempli le formulaire. */
export const MIN_FILL_TIME_MS = 3_000;

const textFields = Object.keys(contactFieldRules) as ContactTextField[];

export type ContactValidation =
  | { ok: true; data: ContactFormFields; simulation?: ContactSimulation; honeypotFilled: boolean; elapsedMs: number }
  | { ok: false; error: "invalid_body" }
  | { ok: false; error: "invalid_fields"; fields: ContactInvalidField[] };

const invalidBody = { ok: false, error: "invalid_body" } as const;

/**
 * Valide un corps de requête déjà parsé. Refuse les clés inconnues, les
 * types inattendus, les valeurs hors liste, trop longues ou mal formées.
 * Les champs facultatifs absents valent "".
 */
export function validateContactPayload(raw: unknown): ContactValidation {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return invalidBody;
  const body = raw as Record<string, unknown>;

  const allowedKeys = new Set<string>(["prestations", ...textFields, "simulation", HONEYPOT_FIELD, "elapsedMs"]);
  if (Object.keys(body).some((key) => !allowedKeys.has(key))) return invalidBody;

  const honeypot = body[HONEYPOT_FIELD];
  if (honeypot !== undefined && typeof honeypot !== "string") return invalidBody;
  const elapsedMs = body.elapsedMs;
  if (typeof elapsedMs !== "number" || !Number.isFinite(elapsedMs) || elapsedMs < 0) return invalidBody;

  const list = body.prestations ?? [];
  if (!Array.isArray(list) || list.length > prestationOptions.length || list.some((item) => typeof item !== "string")) {
    return invalidBody;
  }

  const data = { prestations: [...new Set(list as string[])] } as ContactFormFields;
  const invalid: ContactInvalidField[] = [];
  if (contactError("prestations", data.prestations)) invalid.push("prestations");

  for (const field of textFields) {
    const value = body[field] ?? "";
    if (typeof value !== "string") return invalidBody;
    data[field] = value.trim();
    if (contactError(field, data[field])) invalid.push(field);
  }
  // L'adresse est normalisée (protocole ajouté) ; elle n'est jamais appelée.
  if (data.siteActuel) data.siteActuel = normalizeWebsite(data.siteActuel) ?? data.siteActuel;

  let simulation: ContactSimulation | undefined;
  if (body.simulation !== undefined) {
    const value = body.simulation as Record<string, unknown> | null;
    if (!value || typeof value !== "object" || Object.keys(value).some((k) => k !== "configuration" && k !== "media")) {
      return invalidBody;
    }
    const media = mediaSummary(value.media);
    if (!media) return invalidBody;
    const configuration = validateConfiguration(value.configuration);
    if (configuration.ok) simulation = { configuration: configuration.value, media };
    else invalid.push("simulation");
  }

  if (invalid.length > 0) return { ok: false, error: "invalid_fields", fields: invalid };
  return { ok: true, data, simulation, honeypotFilled: Boolean(honeypot?.trim()), elapsedMs };
}
