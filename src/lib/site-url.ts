import { isBlockedDomain } from "@/lib/contact-recipient";

/**
 * URL publique du site, ou `null` tant qu'aucune adresse fiable n'est
 * configurée. Aucune valeur par défaut : sans URL valide, le site n'émet ni
 * canonical ni sitemap et reste fermé à l'indexation.
 *
 * Valeur acceptée : une URL `https://`, hors domaines tiers bloqués (voir
 * lib/contact-recipient.ts). Seule l'origine est conservée.
 */
export function resolveSiteUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || isBlockedDomain(url.hostname)) return null;
  return url.origin;
}
