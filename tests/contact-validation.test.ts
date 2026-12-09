import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { metierOptions, budgetOptions } from "@/data/contact-form";
import { HONEYPOT_FIELD, isValidEmail, isValidPhone, validateContactPayload } from "@/lib/contact-validation";

const valid = { nom: "Personne Test", email: "personne@example.test", metier: "Commerçants", ville: "Istres", elapsedMs: 9000 };

describe("validation du formulaire de contact", () => {
  it("accepte une demande minimale valide et normalise les champs absents", () => {
    const result = validateContactPayload(valid);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.commentaires, "");
      assert.equal(result.honeypotFilled, false);
    }
  });

  it("accepte les profils généraux comme les métiers du bâtiment", () => {
    for (const metier of ["Indépendants", "TPE et PME", "Plombiers", "Autre"]) {
      assert.ok(metierOptions.includes(metier), metier);
      assert.equal(validateContactPayload({ ...valid, metier }).ok, true, metier);
    }
  });

  it("refuse un choix hors liste", () => {
    const result = validateContactPayload({ ...valid, metier: "Astronaute" });
    assert.deepEqual(result, { ok: false, error: "invalid_fields", fields: ["metier"] });
  });

  it("refuse les clés inconnues, les types inattendus et un délai absent", () => {
    assert.equal(validateContactPayload({ ...valid, admin: "1" }).ok, false);
    assert.equal(validateContactPayload({ ...valid, nom: 42 }).ok, false);
    assert.equal(validateContactPayload({ ...valid, elapsedMs: undefined }).ok, false);
    assert.equal(validateContactPayload([valid]).ok, false);
  });

  it("exige un moyen de recontact", () => {
    const result = validateContactPayload({ ...valid, email: "" });
    assert.deepEqual(result, { ok: false, error: "invalid_fields", fields: ["telephone", "email"] });
  });

  it("refuse les retours à la ligne dans un champ simple (injection d'en-tête)", () => {
    assert.equal(validateContactPayload({ ...valid, nom: "A\r\nBcc: x@example.test" }).ok, false);
  });

  it("signale le champ piège", () => {
    const result = validateContactPayload({ ...valid, [HONEYPOT_FIELD]: "robot" });
    assert.equal(result.ok && result.honeypotFilled, true);
  });

  it("contrôle les formats d'adresse et de téléphone", () => {
    assert.equal(isValidEmail("a@b.fr"), true);
    assert.equal(isValidEmail("a@b"), false);
    assert.equal(isValidPhone("+33 6 12 34 56 78"), true);
    assert.equal(isValidPhone("123"), false);
  });

  it("conserve les montants affichés dans le formulaire", () => {
    assert.deepEqual(budgetOptions, [
      "Essentiel — à partir de 690 € TTC",
      "Business — à partir de 990 € TTC",
      "Premium — à partir de 1490 € TTC",
      "Je ne sais pas encore",
    ]);
  });
});
