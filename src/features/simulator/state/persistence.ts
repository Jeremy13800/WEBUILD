import { validateConfiguration } from "../schemas/configuration";
import type { SimulatorConfiguration } from "../types";

/**
 * Sauvegarde locale FACULTATIVE, activée par le visiteur. Elle ne contient
 * que la configuration textuelle : ni photographies, ni logo, ni coordonnées.
 */
export const STORAGE_KEY = "simulator-config-v1";

export function loadSaved(storage: Pick<Storage, "getItem"> | null): SimulatorConfiguration | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = validateConfiguration(JSON.parse(raw));
    return parsed.ok ? parsed.value : null;
  } catch {
    return null;
  }
}

export function save(storage: Pick<Storage, "setItem"> | null, config: SimulatorConfiguration): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(config));
    return storage !== null;
  } catch {
    return false;
  }
}

export function clearSaved(storage: Pick<Storage, "removeItem"> | null) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* stockage indisponible : rien à effacer */
  }
}

export function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
