import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { siteConfig } from "@/data/site";
import { resolveContactRecipients } from "@/lib/contact-recipient";
import { clientKey } from "@/lib/rate-limit";
import { DUPLICATE_WINDOW_MS, quoteLimiter, recentQuotes } from "@/features/simulator/server/protection";
import { QUOTE_MAX_BODY_BYTES, QUOTE_MIN_FILL_TIME_MS, validateQuoteRequest } from "@/features/simulator/schemas/quote";
import { quoteEmailBody, quoteEmailSubject } from "@/features/simulator/utils/quote-email";

/**
 * Demande de devis issue du simulateur.
 *
 * Mêmes garde-fous que /api/contact, dans le même ordre : configuration du
 * service (503 avant toute lecture), type et taille du corps, JSON, validation
 * stricte, champ piège, délai minimal de remplissage — puis limitation de
 * débit et dédoublonnage — avant tout appel à Resend. Le destinataire vient
 * uniquement de `CONTACT_TO_EMAIL`. Les logs ne contiennent jamais de donnée
 * personnelle. Les photographies ne transitent jamais par cette route.
 */

const reject = (status: number, error: string, extra?: Record<string, unknown>) =>
  NextResponse.json({ ok: false, error, ...extra }, { status });

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const recipients = resolveContactRecipients(process.env.CONTACT_TO_EMAIL);
  if (!apiKey || !recipients.ok) {
    console.error("Quote route misconfigured:", !apiKey ? "RESEND_API_KEY missing" : `CONTACT_TO_EMAIL ${recipients.ok ? "ok" : recipients.reason}`);
    return reject(503, "not_configured");
  }

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return reject(415, "invalid_body");
  if (Number(request.headers.get("content-length")) > QUOTE_MAX_BODY_BYTES) return reject(413, "payload_too_large");

  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > QUOTE_MAX_BODY_BYTES) return reject(413, "payload_too_large");
    body = JSON.parse(text);
  } catch {
    return reject(400, "invalid_body");
  }

  const result = validateQuoteRequest(body);
  if (!result.ok) {
    return result.error === "invalid_fields" ? reject(422, "invalid_fields", { fields: result.fields }) : reject(400, "invalid_body");
  }

  if (result.honeypotFilled) {
    console.warn("Quote route: honeypot triggered");
    return NextResponse.json({ ok: true });
  }
  if (result.data.elapsedMs < QUOTE_MIN_FILL_TIME_MS) {
    console.warn("Quote route: submitted too fast");
    return reject(429, "too_fast");
  }
  if (!quoteLimiter.allow(clientKey(request.headers))) {
    console.warn("Quote route: rate limited");
    return reject(429, "rate_limited");
  }

  // Double soumission : la même demande n'est transmise qu'une fois.
  const fingerprint = createHash("sha256").update(JSON.stringify([result.data.contact, result.data.configuration])).digest("hex");
  const now = Date.now();
  for (const [key, at] of recentQuotes) if (now - at > DUPLICATE_WINDOW_MS) recentQuotes.delete(key);
  if (recentQuotes.has(fingerprint)) return NextResponse.json({ ok: true, duplicate: true });

  const from = process.env.CONTACT_FROM_EMAIL || `${siteConfig.name} <onboarding@resend.dev>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: recipients.to,
        reply_to: result.data.contact.email,
        subject: quoteEmailSubject(result.data),
        text: quoteEmailBody(result.data),
      }),
    });
    if (!res.ok) {
      console.error("Resend error: HTTP", res.status);
      return reject(502, "send_failed");
    }
    recentQuotes.set(fingerprint, now);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Quote route error:", err instanceof Error ? err.name : "unknown");
    return reject(502, "send_failed");
  }
}
