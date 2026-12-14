import { budgetOptions, delaiOptions } from "@/data/contact-form";
import { isValidEmail, isValidPhone } from "@/lib/contact-formats";
import type { QuoteContact, QuoteRequest } from "../types";
import { validateConfiguration } from "./configuration";

export const QUOTE_MAX_BODY_BYTES = 24_000;
/** Sous ce délai, la demande n'a pas pu être relue par une personne. */
export const QUOTE_MIN_FILL_TIME_MS = 4_000;
export const QUOTE_HONEYPOT = "website";

export const QUOTE_LIMITS = { name: 100, email: 254, phone: 30, company: 120, currentSite: 200, message: 2000 } as const;

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LINEBREAK = /[\r\n\t]/;
const SITE = /^(https?:\/\/)?[^\s/$.?#][^\s]*\.[^\s]{2,}$/i;

export type QuoteField = keyof QuoteContact;

export function quoteFieldError(field: QuoteField, value: string): string | null {
  const v = value.trim();
  const required = field === "name" || field === "email";
  if (!v) return required ? "Ce champ est requis." : null;
  const max = field in QUOTE_LIMITS ? QUOTE_LIMITS[field as keyof typeof QUOTE_LIMITS] : 100;
  if (v.length > max) return `${max} caractères maximum.`;
  if (CONTROL.test(v) || (field !== "message" && LINEBREAK.test(v))) return "Caractères non autorisés.";
  if (field === "name" && v.length < 2) return "2 caractères minimum.";
  if (field === "email" && !isValidEmail(v)) return "Adresse e-mail invalide.";
  if (field === "phone" && !isValidPhone(v)) return "Numéro de téléphone invalide.";
  if (field === "currentSite" && !SITE.test(v)) return "Adresse de site invalide.";
  if (field === "budget" && !budgetOptions.includes(v)) return "Choix non reconnu.";
  if (field === "timeline" && !delaiOptions.includes(v)) return "Choix non reconnu.";
  return null;
}

export const quoteFields: readonly QuoteField[] = ["name", "email", "phone", "company", "currentSite", "budget", "timeline", "message"];

export function emptyContact(company = ""): QuoteContact {
  return { name: "", email: "", phone: "", company, currentSite: "", budget: "", timeline: "", message: "" };
}

export function contactErrors(contact: QuoteContact): Partial<Record<QuoteField, string>> {
  const out: Partial<Record<QuoteField, string>> = {};
  for (const f of quoteFields) {
    const err = quoteFieldError(f, contact[f]);
    if (err) out[f] = err;
  }
  return out;
}

export type QuoteValidation =
  | { ok: true; data: QuoteRequest; honeypotFilled: boolean }
  | { ok: false; error: "invalid_body" }
  | { ok: false; error: "invalid_fields"; fields: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Résumé des médias de la simulation (jamais les fichiers), ou `null` si la forme est inattendue. */
export function mediaSummary(media: unknown): QuoteRequest["media"] | null {
  if (!isObj(media) || Object.keys(media).some((k) => !["logo", "hero", "extras"].includes(k))) return null;
  const { logo, hero, extras } = media;
  if (typeof logo !== "boolean" || typeof hero !== "boolean") return null;
  if (typeof extras !== "number" || !Number.isInteger(extras) || extras < 0 || extras > 6) return null;
  return { logo, hero, extras };
}

/** Validation serveur d'une demande de devis (source de vérité, indépendante du navigateur). */
export function validateQuoteRequest(raw: unknown): QuoteValidation {
  if (!isObj(raw)) return { ok: false, error: "invalid_body" };
  const keys = ["contact", "configuration", "media", "elapsedMs", QUOTE_HONEYPOT];
  if (Object.keys(raw).some((k) => !keys.includes(k))) return { ok: false, error: "invalid_body" };

  const { contact, media, elapsedMs } = raw;
  const website = raw[QUOTE_HONEYPOT];
  if (website !== undefined && typeof website !== "string") return { ok: false, error: "invalid_body" };
  if (typeof elapsedMs !== "number" || !Number.isFinite(elapsedMs) || elapsedMs < 0) return { ok: false, error: "invalid_body" };
  if (!isObj(contact) || !isObj(media)) return { ok: false, error: "invalid_body" };
  if (Object.keys(contact).some((k) => !(quoteFields as readonly string[]).includes(k))) return { ok: false, error: "invalid_body" };
  const summary = mediaSummary(media);
  if (!summary) return { ok: false, error: "invalid_body" };

  const c = emptyContact();
  for (const f of quoteFields) {
    const v = contact[f] ?? "";
    if (typeof v !== "string") return { ok: false, error: "invalid_body" };
    c[f] = v.trim();
  }
  const fields: string[] = quoteFields.filter((f) => quoteFieldError(f, c[f]));

  const cfg = validateConfiguration(raw.configuration);
  if (!cfg.ok) return { ok: false, error: "invalid_fields", fields: [...fields, "configuration"] };
  if (cfg.value.business.name.length < 2) fields.push("configuration");

  if (fields.length > 0) return { ok: false, error: "invalid_fields", fields };
  return {
    ok: true,
    honeypotFilled: Boolean(website?.trim()),
    data: {
      contact: c,
      configuration: cfg.value,
      media: summary,
      elapsedMs,
    },
  };
}
