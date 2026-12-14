import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { budgetOptions, contactBudgetOptions, contactDelaiOptions, prestationOptions } from "@/data/contact-form";
import {
  HONEYPOT_FIELD,
  REQUIRED_MESSAGES,
  contactError,
  isValidEmail,
  isValidPhone,
  normalizeWebsite,
} from "@/lib/contact-validation";
import { validateContactPayload } from "@/lib/contact-payload";
import { defaultConfiguration } from "@/features/simulator/schemas/configuration";

const valid = {
  prestations: ["Création d'un site internet"],
  description: "Un site pour présenter mon salon.",
  nom: "Personne Test",
  email: "personne@example.test",
  elapsedMs: 9000,
};

const fields = (payload: unknown) => {
  const result = validateContactPayload(payload);
  return !result.ok && result.error === "invalid_fields" ? result.fields : [];
};

describe("validation du formulaire de contact", () => {
  it("accepte une demande minimale : projet et coordonnées, rien d'autre", () => {
    const result = validateContactPayload(valid);
    assert.equal(result.ok, true);
    if (result.ok) {
      for (const field of ["secteur", "siteActuel", "budget", "delai", "offre", "entreprise", "telephone"] as const) {
        assert.equal(result.data[field], "", field);
      }
      assert.equal(result.simulation, undefined);
      assert.equal(result.honeypotFilled, false);
    }
  });

  it("exige la prestation, la description, le nom et l'e-mail", () => {
    assert.deepEqual(fields({ elapsedMs: 9000 }), ["prestations", "description", "nom", "email"]);
    assert.deepEqual(fields({ ...valid, prestations: [] }), ["prestations"]);
    assert.deepEqual(fields({ ...valid, description: "   " }), ["description"]);
    // Le téléphone seul ne suffit plus.
    assert.deepEqual(fields({ ...valid, email: "", telephone: "06 12 34 56 78" }), ["email"]);
    assert.equal(contactError("email", ""), REQUIRED_MESSAGES.email);
  });

  it("n'exige plus ni métier ni ville, et refuse les anciens champs", () => {
    for (const old of ["metier", "ville", "zoneIntervention", "commentaires"]) {
      assert.deepEqual(validateContactPayload({ ...valid, [old]: "x" }), { ok: false, error: "invalid_body" }, old);
    }
  });

  it("accepte plusieurs prestations connues et refuse les autres", () => {
    assert.equal(validateContactPayload({ ...valid, prestations: [...prestationOptions] }).ok, true);
    assert.deepEqual(fields({ ...valid, prestations: ["Fusée"] }), ["prestations"]);
    assert.equal(validateContactPayload({ ...valid, prestations: "Design UX/UI" }).ok, false);
    assert.equal(validateContactPayload({ ...valid, prestations: [1] }).ok, false);
  });

  it("borne la description sans longueur minimale excessive", () => {
    assert.equal(validateContactPayload({ ...valid, description: "Un site web" }).ok, true);
    assert.deepEqual(fields({ ...valid, description: "Site" }), ["description"]);
    assert.equal(validateContactPayload({ ...valid, description: "a".repeat(3000) }).ok, true);
    assert.deepEqual(fields({ ...valid, description: "a".repeat(3001) }), ["description"]);
    assert.equal(validateContactPayload({ ...valid, description: "Ligne 1\nLigne 2, à la suite." }).ok, true);
  });

  it("accepte un secteur libre", () => {
    for (const secteur of ["Restauration", "Technologie", "Plomberie", "Galerie d'art à Lyon"]) {
      assert.equal(validateContactPayload({ ...valid, secteur }).ok, true, secteur);
    }
  });

  it("normalise l'adresse du site, avec ou sans protocole", () => {
    assert.equal(normalizeWebsite("votre-site.fr"), "https://votre-site.fr");
    assert.equal(normalizeWebsite("  www.exemple.com/boutique "), "https://www.exemple.com/boutique");
    assert.equal(normalizeWebsite("http://exemple.fr/"), "http://exemple.fr/");
    assert.equal(normalizeWebsite("café-de-la-gare.fr"), "https://xn--caf-de-la-gare-dkb.fr");
    for (const bad of ["aucun", "un site", "javascript:alert(1)", "ftp://exemple.fr", "https://moi:secret@exemple.fr", "localhost", "exemple", "127.0.0.1"]) {
      assert.equal(normalizeWebsite(bad), null, bad);
    }
    const result = validateContactPayload({ ...valid, siteActuel: "votre-site.fr" });
    assert.equal(result.ok && result.data.siteActuel, "https://votre-site.fr");
    assert.deepEqual(fields({ ...valid, siteActuel: "pas un site" }), ["siteActuel"]);
  });

  it("n'accepte que les budgets et délais proposés", () => {
    for (const budget of contactBudgetOptions) assert.equal(validateContactPayload({ ...valid, budget }).ok, true, budget);
    for (const delai of contactDelaiOptions) assert.equal(validateContactPayload({ ...valid, delai }).ok, true, delai);
    assert.deepEqual(fields({ ...valid, budget: budgetOptions[0], delai: "Hier" }), ["budget", "delai"]);
    assert.equal(validateContactPayload({ ...valid, offre: "business" }).ok, true);
    assert.deepEqual(fields({ ...valid, offre: "gratuit" }), ["offre"]);
  });

  it("refuse les clés inconnues, les types inattendus et un délai absent", () => {
    assert.equal(validateContactPayload({ ...valid, admin: "1" }).ok, false);
    assert.equal(validateContactPayload({ ...valid, nom: 42 }).ok, false);
    assert.equal(validateContactPayload({ ...valid, elapsedMs: undefined }).ok, false);
    assert.equal(validateContactPayload([valid]).ok, false);
  });

  it("refuse les retours à la ligne dans un champ simple (injection d'en-tête)", () => {
    assert.equal(validateContactPayload({ ...valid, nom: "A\r\nBcc: x@example.test" }).ok, false);
    assert.equal(validateContactPayload({ ...valid, entreprise: "A\nB" }).ok, false);
  });

  it("signale le champ piège", () => {
    const result = validateContactPayload({ ...valid, [HONEYPOT_FIELD]: "robot" });
    assert.equal(result.ok && result.honeypotFilled, true);
  });

  it("contrôle les formats d'adresse et de téléphone, tous pays", () => {
    assert.equal(isValidEmail("a@b.fr"), true);
    assert.equal(isValidEmail("a@b"), false);
    for (const phone of ["+33 6 12 34 56 78", "+1 (415) 555-2671", "+41 44 668 18 00", "+212 612-345678"]) assert.equal(isValidPhone(phone), true, phone);
    assert.equal(isValidPhone("123"), false);
    assert.equal(isValidPhone("appelez-moi"), false);
  });

  it("valide la configuration jointe du simulateur", () => {
    const simulation = { configuration: defaultConfiguration(), media: { logo: false, hero: true, extras: 2 } };
    const result = validateContactPayload({ ...valid, simulation });
    assert.equal(result.ok && result.simulation?.media.extras, 2);
    assert.deepEqual(fields({ ...valid, simulation: { ...simulation, configuration: { ...simulation.configuration, direction: "neon" } } }), ["simulation"]);
    assert.equal(validateContactPayload({ ...valid, simulation: { ...simulation, media: { logo: "oui", hero: true, extras: 0 } } }).ok, false);
    assert.equal(validateContactPayload({ ...valid, simulation: { ...simulation, contact: {} } }).ok, false);
    assert.equal(validateContactPayload({ ...valid, simulation: null }).ok, false);
  });
});
