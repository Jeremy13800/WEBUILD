// Simulateur : validation des demandes de devis, e-mail, route /api/quote-request
// (appel à Resend simulé : aucun e-mail n'est envoyé) et parcours complets.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { POST } from "@/app/api/quote-request/route";
import { resetProtections } from "@/features/simulator/server/protection";
import { QUOTE_MAX_BODY_BYTES, contactErrors, emptyContact, validateQuoteRequest } from "@/features/simulator/schemas/quote";
import { defaultConfiguration, validateConfiguration } from "@/features/simulator/schemas/configuration";
import { quoteEmailBody, quoteEmailSubject } from "@/features/simulator/utils/quote-email";
import { directionIds } from "@/features/simulator/config/directions";
import { initialState, reducer } from "@/features/simulator/state/reducer";
import type { SimulatorAction } from "@/features/simulator/state/reducer";
import { submitQuote } from "@/features/simulator/utils/quote-client";
import { budgetOptions } from "@/data/contact-form";
import type { DirectionId, IndustryId, QuoteRequest } from "@/features/simulator/types";

const config = () => {
  const c = defaultConfiguration();
  c.business.name = "Atelier Dupont";
  c.business.city = "Istres";
  return c;
};
const payload = (over: Record<string, unknown> = {}) => ({
  contact: { ...emptyContact("Atelier Dupont"), name: "Personne Test", email: "personne@example.test" },
  configuration: config(),
  media: { logo: false, hero: true, extras: 2 },
  elapsedMs: 20_000,
  ...over,
});

describe("validation d'une demande de devis", () => {
  it("accepte une demande valide, champs facultatifs vides", () => {
    const r = validateQuoteRequest(payload());
    assert.equal(r.ok, true);
  });

  it("accepte tous les champs renseignés", () => {
    const contact = { name: "Léa Müller", email: "lea@example.test", phone: "+33 6 12 34 56 78", company: "Müller & Co", currentSite: "https://exemple.fr", budget: budgetOptions[0], timeline: "Dans le mois", message: "Bonjour,\nmerci." };
    assert.equal(validateQuoteRequest(payload({ contact })).ok, true);
  });

  const bad: [string, Record<string, unknown>][] = [
    ["e-mail invalide", { contact: { ...emptyContact(), name: "Test", email: "faux" } }],
    ["nom vide", { contact: { ...emptyContact(), email: "a@example.test" } }],
    ["téléphone invalide", { contact: { ...emptyContact(), name: "Test", email: "a@example.test", phone: "abc" } }],
    ["budget hors liste", { contact: { ...emptyContact(), name: "Test", email: "a@example.test", budget: "1 million" } }],
    ["injection d'en-tête dans le nom", { contact: { ...emptyContact(), name: "Test\r\nBcc: x@example.test", email: "a@example.test" } }],
    ["champ de contact inconnu", { contact: { ...emptyContact(), name: "Test", email: "a@example.test", role: "x" } }],
    ["clé inconnue à la racine", { extra: true }],
    ["médias : trop de photos", { media: { logo: false, hero: false, extras: 9 } }],
    ["médias : types faux", { media: { logo: "oui", hero: false, extras: 0 } }],
    ["délai absent", { elapsedMs: undefined }],
    ["configuration invalide", { configuration: { ...config(), direction: "neon" } }],
    ["configuration sans nom d'entreprise", { configuration: defaultConfiguration() }],
  ];
  for (const [label, over] of bad) {
    it(`refuse : ${label}`, () => {
      assert.equal(validateQuoteRequest(payload(over)).ok, false);
    });
  }

  it("signale le champ piège rempli sans refuser", () => {
    const r = validateQuoteRequest(payload({ website: "http://spam" }));
    assert.equal(r.ok && r.honeypotFilled, true);
  });

  it("valide côté interface avec les mêmes règles", () => {
    assert.ok(contactErrors(emptyContact()).name);
    assert.ok(contactErrors(emptyContact()).email);
    assert.deepEqual(contactErrors({ ...emptyContact(), name: "Ok Ok", email: "ok@example.test" }), {});
  });
});

describe("e-mail de devis", () => {
  const request = () => validateQuoteRequest(payload({ configuration: { ...config(), advancedNote: "Besoin d'un CRM", features: ["formulaire", "vente"] } })) as { ok: true; data: QuoteRequest };

  it("est organisé par catégories et lisible", () => {
    const body = quoteEmailBody(request().data);
    for (const title of ["CONTACT", "ENTREPRISE", "DIRECTION ARTISTIQUE", "CONTENUS", "STRUCTURE", "FONCTIONNALITÉS", "MÉDIAS UTILISÉS"]) assert.match(body, new RegExp(`── ${title}`));
    assert.match(body, /Atelier Dupont/);
    assert.match(body, /Besoins avancés \(étude personnalisée\) : Vente en ligne/);
    assert.match(body, /Photographie principale : oui/);
    assert.match(body, /non joints/i);
    assert.match(body, /Schéma de configuration : v1/);
  });

  it("est en texte brut : le HTML saisi reste du texte et l'objet tient sur une ligne", () => {
    const c = { ...config() };
    c.business.name = "<img src=x onerror=alert(1)>";
    const r = validateQuoteRequest(payload({ configuration: c })) as { ok: true; data: QuoteRequest };
    assert.match(quoteEmailBody(r.data), /<img src=x/);
    assert.doesNotMatch(quoteEmailSubject(r.data), /[\r\n]/);
  });
});

describe("route /api/quote-request", () => {
  const realFetch = globalThis.fetch;
  const originalEnv = { ...process.env };
  let sent: { url: string; body: Record<string, unknown> }[] = [];
  let upstream = 200;
  const request = (body: unknown, headers: Record<string, string> = { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.7" }) =>
    new Request("http://localhost/api/quote-request", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
  const call = async (body: unknown, headers?: Record<string, string>) => {
    const res = await POST(request(body, headers));
    return { status: res.status, data: await res.json() };
  };

  beforeEach(() => {
    sent = [];
    upstream = 200;
    resetProtections();
    process.env.RESEND_API_KEY = "cle-de-test";
    process.env.CONTACT_TO_EMAIL = "destinataire@example.test";
    delete process.env.CONTACT_FROM_EMAIL;
    mock.method(console, "error", () => {});
    mock.method(console, "warn", () => {});
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return new Response("{}", { status: upstream });
    }) as typeof fetch;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    process.env = { ...originalEnv };
    mock.restoreAll();
  });

  it("transmet une demande valide au seul destinataire configuré", async () => {
    assert.deepEqual(await call(payload()), { status: 200, data: { ok: true } });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, "https://api.resend.com/emails");
    assert.deepEqual(sent[0].body.to, ["destinataire@example.test"]);
    assert.equal(sent[0].body.reply_to, "personne@example.test");
    assert.match(String(sent[0].body.subject), /Atelier Dupont/);
    assert.doesNotMatch(JSON.stringify(sent[0].body), /webuild/i);
  });

  it("refuse tout envoi sans configuration ou vers un domaine bloqué, avant de lire la demande", async () => {
    delete process.env.RESEND_API_KEY;
    assert.equal((await call(payload())).status, 503);
    process.env.RESEND_API_KEY = "cle";
    process.env.CONTACT_TO_EMAIL = "contact@webuild.fr";
    assert.equal((await call("{pas du json")).status, 503);
    delete process.env.CONTACT_TO_EMAIL;
    assert.equal((await call(payload())).status, 503);
    assert.equal(sent.length, 0);
  });

  it("refuse mauvais type, JSON invalide et corps trop gros", async () => {
    assert.equal((await call(payload(), { "Content-Type": "text/plain" })).status, 415);
    assert.equal((await call("{")).status, 400);
    const huge = payload({ contact: { ...emptyContact(), name: "Test", email: "a@example.test", message: "x".repeat(QUOTE_MAX_BODY_BYTES) } });
    assert.equal((await call(huge)).status, 413);
    assert.equal(sent.length, 0);
  });

  it("renvoie les champs invalides sans envoyer", async () => {
    const r = await call(payload({ contact: { ...emptyContact(), name: "Test", email: "faux" } }));
    assert.equal(r.status, 422);
    assert.ok(r.data.fields.includes("email"));
    assert.equal(sent.length, 0);
  });

  it("répond comme un succès au champ piège, sans rien envoyer", async () => {
    assert.deepEqual(await call(payload({ website: "http://spam" })), { status: 200, data: { ok: true } });
    assert.equal(sent.length, 0);
  });

  it("refuse une demande envoyée trop vite", async () => {
    const r = await call(payload({ elapsedMs: 300 }));
    assert.equal(r.status, 429);
    assert.equal(r.data.error, "too_fast");
    assert.equal(sent.length, 0);
  });

  it("ne transmet qu'une fois une double soumission identique", async () => {
    assert.equal((await call(payload())).data.ok, true);
    const second = await call(payload());
    assert.deepEqual(second, { status: 200, data: { ok: true, duplicate: true } });
    assert.equal(sent.length, 1);
  });

  it("limite le débit d'un même client (envois abusifs)", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const c = config();
      c.business.name = `Entreprise ${i}`;
      statuses.push((await call(payload({ configuration: c }))).status);
    }
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429, 429]);
    assert.equal(sent.length, 5);
    // Un autre client n'est pas pénalisé.
    assert.equal((await call(payload(), { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.9" })).status, 200);
  });

  it("signale honnêtement un échec du service d'envoi, sans simuler de réussite", async () => {
    upstream = 500;
    const r = await call(payload());
    assert.deepEqual(r, { status: 502, data: { ok: false, error: "send_failed" } });
    // Réessayer après un échec est permis (rien n'a été mémorisé comme envoyé).
    upstream = 200;
    assert.equal((await call(payload())).status, 200);
  });

  it("ne consigne jamais de donnée personnelle", async () => {
    const logs: string[] = [];
    mock.restoreAll();
    mock.method(console, "error", (...a: unknown[]) => logs.push(a.join(" ")));
    mock.method(console, "warn", (...a: unknown[]) => logs.push(a.join(" ")));
    upstream = 500;
    await call(payload());
    await call(payload({ website: "x" }));
    delete process.env.RESEND_API_KEY;
    await call(payload());
    assert.ok(logs.length > 0);
    assert.doesNotMatch(logs.join("\n"), /personne@example|Personne Test|Atelier Dupont|Istres|203\.0\.113/);
  });
});

describe("client de devis (fetch injecté)", () => {
  const media = initialState().media;
  const outcome = (status: number, error?: string) =>
    submitQuote(emptyContact(), config(), media, 9000, "", (async () => new Response(JSON.stringify({ error }), { status })) as typeof fetch);

  it("traduit chaque échec en message honnête", async () => {
    assert.equal((await outcome(200)).ok, true);
    for (const [status, kind] of [[503, "not_configured"], [429, "rate_limited"], [422, "invalid"], [502, "server"]] as const) {
      const r = await outcome(status);
      assert.equal(r.ok === false && r.kind, kind);
    }
    const r = await submitQuote(emptyContact(), config(), media, 9000, "", (async () => { throw new Error("réseau"); }) as typeof fetch);
    assert.equal(r.ok === false && r.kind, "network");
  });

  it("ne joint jamais les photographies : seulement leur nombre", async () => {
    let body = "";
    const state = reducer(initialState(), { type: "setHero", asset: { id: "h", kind: "hero", name: "secret.jpg", width: 1, height: 1, url: "blob:secret" } });
    await submitQuote(emptyContact(), config(), state.media, 9000, "", (async (_u: unknown, init?: RequestInit) => ((body = String(init?.body)), new Response("{}"))) as typeof fetch);
    assert.doesNotMatch(body, /secret|blob:/);
    assert.match(body, /"hero":true/);
  });
});

describe("parcours complets (logique) : cinq profils, six directions", () => {
  const personas: { industry: IndustryId; name: string; city: string; direction: DirectionId; actions: SimulatorAction[] }[] = [
    { industry: "artisanat", name: "Dupont Plomberie", city: "Istres", direction: "signature", actions: [] },
    { industry: "restauration", name: "Chez Léon", city: "Martigues", direction: "naturel", actions: [{ type: "toggleFeature", id: "reservation" }] },
    { industry: "photo", name: "Studio Lumière", city: "Aix-en-Provence", direction: "editorial", actions: [{ type: "heroFocus", value: "top" }] },
    { industry: "conseil", name: "Martin Conseil", city: "", direction: "corporate", actions: [{ type: "toggleFeature", id: "outil-metier" }, { type: "advancedNote", value: "Lien avec notre CRM" }] },
    { industry: "autre", name: "Bougies de Provence", city: "Salon-de-Provence", direction: "impact", actions: [{ type: "business", patch: { customIndustry: "Fabrication de bougies" } }] },
  ];
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    resetProtections();
    process.env.RESEND_API_KEY = "cle-de-test";
    process.env.CONTACT_TO_EMAIL = "destinataire@example.test";
    mock.method(console, "warn", () => {});
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    mock.restoreAll();
  });

  for (const p of personas) {
    it(`${p.industry} : configuration → validation → aperçu → devis`, async () => {
      const calls: string[] = [];
      globalThis.fetch = (async (url: string | URL | Request) => (calls.push(String(url)), new Response("{}"))) as typeof fetch;
      let s = initialState();
      s = [{ type: "business", patch: { name: p.name, city: p.city } } as SimulatorAction, { type: "industry", industry: p.industry } as SimulatorAction, { type: "direction", direction: p.direction } as SimulatorAction, ...p.actions].reduce(reducer, s);
      assert.equal(validateConfiguration(s.config).ok, true);
      const res = await POST(
        new Request("http://localhost/api/quote-request", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": `192.0.2.${personas.indexOf(p) + 1}` },
          body: JSON.stringify({ contact: { ...emptyContact(p.name), name: "Personne Test", email: "p@example.test" }, configuration: s.config, media: { logo: false, hero: false, extras: 0 }, elapsedMs: 15_000 }),
        }),
      );
      assert.equal(res.status, 200);
      assert.deepEqual(calls, ["https://api.resend.com/emails"]);
    });
  }

  it("chacune des six directions produit une configuration valide et un devis accepté", async () => {
    for (const direction of directionIds) {
      resetProtections();
      const s = [{ type: "business", patch: { name: `Test ${direction}` } } as SimulatorAction, { type: "direction", direction } as SimulatorAction].reduce(reducer, initialState());
      const r = validateQuoteRequest({ contact: { ...emptyContact(), name: "Personne Test", email: "p@example.test" }, configuration: s.config, media: { logo: false, hero: false, extras: 0 }, elapsedMs: 9000 });
      assert.equal(r.ok, true, direction);
    }
  });
});
