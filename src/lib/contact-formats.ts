/** Formats communs aux formulaires (contact et demande de devis du simulateur). */

const EMAIL_PATTERN = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-z]{2,}$/i;

export function isValidEmail(value: string) {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

/** Tous pays : chiffres, espaces, points, tirets, parenthèses et "+" initial ; 8 à 15 chiffres. */
export function isValidPhone(value: string) {
  if (!/^\+?[0-9 .()-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "").length;
  return digits >= 8 && digits <= 15;
}

/**
 * Adresse de site saisie librement (« exemple.fr », « https://www.exemple.fr/page ») :
 * renvoie l'adresse complète, ou `null` si ce n'en est pas une. Aucune requête
 * n'est faite vers cette adresse.
 */
export function normalizeWebsite(value: string): string | null {
  const input = value.trim();
  if (!input || /\s/.test(input)) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    // Un nom de domaine : au moins un point et une extension alphabétique (ou internationalisée).
    if (!/^(?=.{4,253}$)([a-z0-9-]+\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/i.test(url.hostname)) return null;
    // Sans chemin, pas de barre finale ajoutée.
    return url.pathname === "/" && !url.search && !url.hash && !input.endsWith("/") ? `${url.protocol}//${url.host}` : url.href;
  } catch {
    return null;
  }
}
