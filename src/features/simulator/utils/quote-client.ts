import type { MediaState, QuoteContact, SimulatorConfiguration } from "../types";

export type QuoteOutcome =
  | { ok: true }
  | { ok: false; kind: "not_configured" | "rate_limited" | "invalid" | "too_fast" | "network" | "server"; message: string };

const MESSAGES: Record<string, string> = {
  not_configured: "Le service d'envoi n'est pas encore disponible. Votre projet est conservé : réessayez plus tard.",
  rate_limited: "Trop de demandes en peu de temps. Patientez un instant avant de réessayer.",
  invalid: "Certaines informations sont invalides. Vérifiez le formulaire.",
  too_fast: "La demande a été envoyée trop vite. Relisez-la puis réessayez dans quelques secondes.",
  network: "La connexion a été interrompue. Votre projet est conservé : vous pouvez réessayer.",
  server: "L'envoi a échoué côté serveur. Votre projet est conservé : vous pouvez réessayer.",
};

const fail = (kind: keyof typeof MESSAGES): QuoteOutcome => ({ ok: false, kind: kind as never, message: MESSAGES[kind] });

/** Transmet la demande. Jamais de succès simulé : seul un `ok` du serveur compte. */
export async function submitQuote(
  contact: QuoteContact,
  configuration: SimulatorConfiguration,
  media: MediaState,
  elapsedMs: number,
  honeypot: string,
  fetcher: typeof fetch = fetch,
): Promise<QuoteOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetcher("/api/quote-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contact,
        configuration,
        media: { logo: media.logo !== null, hero: media.hero !== null, extras: media.extras.length },
        elapsedMs,
        website: honeypot,
      }),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.status === 503) return fail("not_configured");
    if (res.status === 429) return fail(data.error === "too_fast" ? "too_fast" : "rate_limited");
    if (res.status === 422 || res.status === 400 || res.status === 413 || res.status === 415) return fail("invalid");
    return fail("server");
  } catch {
    return fail("network");
  } finally {
    clearTimeout(timer);
  }
}
