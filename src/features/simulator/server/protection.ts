import { createRateLimiter } from "@/lib/rate-limit";

/** Protections en mémoire de /api/quote-request (meilleur effort, voir lib/rate-limit.ts). */
export const quoteLimiter = createRateLimiter({ max: 5, windowMs: 10 * 60_000 });
export const recentQuotes = new Map<string, number>();
export const DUPLICATE_WINDOW_MS = 2 * 60_000;

export function resetProtections() {
  quoteLimiter.reset();
  recentQuotes.clear();
}
