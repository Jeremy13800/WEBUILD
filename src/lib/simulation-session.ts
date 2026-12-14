/**
 * Accès au stockage de session du passage simulateur → formulaire. Volontairement
 * sans dépendance : le formulaire l'utilise pour savoir s'il doit charger le reste.
 */
export const HANDOFF_KEY = "contact-simulation-v1";

export function sessionStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function hasHandoff(storage: Pick<Storage, "getItem"> | null): boolean {
  try {
    return Boolean(storage?.getItem(HANDOFF_KEY));
  } catch {
    return false;
  }
}

export function clearHandoff(storage: Pick<Storage, "removeItem"> | null) {
  try {
    storage?.removeItem(HANDOFF_KEY);
  } catch {
    /* stockage indisponible : rien à effacer */
  }
}
