// Intégration : la route de contact complète, avec l'appel à Resend simulé.
// Aucun e-mail n'est envoyé.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { POST } from "@/app/api/contact/route";

const valid = { nom: "Personne Test", email: "personne@example.test", metier: "Indépendants", ville: "Istres", elapsedMs: 9000 };

const request = (body: unknown, headers: Record<string, string> = { "Content-Type": "application/json" }) =>
  new Request("http://localhost/api/contact", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const realFetch = globalThis.fetch;
const originalEnv = { ...process.env };
let sent: { url: string; body: Record<string, unknown> }[] = [];
let upstreamStatus = 200;

beforeEach(() => {
  sent = [];
  upstreamStatus = 200;
  process.env.RESEND_API_KEY = "cle-de-test";
  process.env.CONTACT_TO_EMAIL = "destinataire@example.test";
  delete process.env.CONTACT_FROM_EMAIL;
  mock.method(console, "error", () => {});
  mock.method(console, "warn", () => {});
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response("{}", { status: upstreamStatus });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...originalEnv };
  mock.restoreAll();
});

async function call(body: unknown, headers?: Record<string, string>) {
  const response = await POST(request(body, headers));
  return { status: response.status, data: await response.json() };
}

describe("route /api/contact", () => {
  it("transmet une demande valide au destinataire configuré", async () => {
    const result = await call(valid);
    assert.deepEqual(result, { status: 200, data: { ok: true } });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, "https://api.resend.com/emails");
    assert.deepEqual(sent[0].body.to, ["destinataire@example.test"]);
    assert.equal(sent[0].body.reply_to, "personne@example.test");
    assert.doesNotMatch(String(sent[0].body.from), /webuild/i);
  });

  it("refuse tout envoi sans configuration ou vers un domaine bloqué", async () => {
    delete process.env.RESEND_API_KEY;
    assert.equal((await call(valid)).status, 503);
    process.env.RESEND_API_KEY = "cle-de-test";
    process.env.CONTACT_TO_EMAIL = "contact@webuild.fr";
    assert.equal((await call(valid)).status, 503);
    assert.equal(sent.length, 0);
  });

  it("refuse un mauvais type de contenu, un JSON invalide et un corps trop gros", async () => {
    assert.equal((await call(valid, { "Content-Type": "text/plain" })).status, 415);
    assert.equal((await call("{")).status, 400);
    assert.equal((await call({ ...valid, commentaires: "x".repeat(17_000) })).status, 413);
    assert.equal(sent.length, 0);
  });

  it("renvoie les champs invalides", async () => {
    const result = await call({ ...valid, email: "faux" });
    assert.equal(result.status, 422);
    assert.ok(result.data.fields.includes("email"));
    assert.equal(sent.length, 0);
  });

  it("répond comme un succès au champ piège, sans rien envoyer", async () => {
    assert.deepEqual(await call({ ...valid, website: "robot" }), { status: 200, data: { ok: true } });
    assert.equal(sent.length, 0);
  });

  it("refuse une demande remplie trop vite", async () => {
    const result = await call({ ...valid, elapsedMs: 500 });
    assert.equal(result.status, 429);
    assert.equal(result.data.error, "too_fast");
    assert.equal(sent.length, 0);
  });

  it("signale un échec du prestataire d'envoi, sans annoncer de succès", async () => {
    upstreamStatus = 500;
    assert.deepEqual(await call(valid), { status: 502, data: { ok: false, error: "send_failed" } });
    globalThis.fetch = (async () => {
      throw new TypeError("réseau");
    }) as typeof fetch;
    assert.equal((await call(valid)).status, 502);
  });
});
