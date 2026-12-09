/**
 * Limiteur de débit en mémoire (fenêtre glissante, par clé).
 *
 * Meilleur effort uniquement : en environnement serverless chaque instance a
 * sa propre mémoire. Il complète — sans le remplacer — la règle de pare-feu
 * Vercel à configurer côté hébergeur (voir README, section Simulateur).
 */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return {
    /** Renvoie `true` si la requête est autorisée, et l'enregistre. */
    allow(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 5_000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}

/** Clé de limitation : premier saut de `x-forwarded-for`, sinon une clé commune. Jamais journalisée. */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
