// Passage d'une configuration du simulateur vers le formulaire de contact.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clearHandoff, describeSimulation, prefillFromSimulation, readHandoff, writeHandoff, HANDOFF_KEY } from "@/lib/simulation-handoff";
import { defaultConfiguration } from "@/features/simulator/schemas/configuration";
import { prestationOptions } from "@/data/contact-form";
import { validateContactPayload } from "@/lib/contact-payload";

const store = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
};
const simulation = () => {
  const configuration = defaultConfiguration();
  configuration.business.name = "Atelier Dupont";
  configuration.business.description = "Menuiserie sur mesure.";
  return { configuration, media: { logo: false, hero: true, extras: 2 } };
};

describe("passage simulateur → formulaire de contact", () => {
  it("relit ce qui a été écrit, puis l'efface", () => {
    const s = store();
    assert.equal(writeHandoff(s, simulation()), true);
    assert.deepEqual(readHandoff(s), simulation());
    clearHandoff(s);
    assert.equal(readHandoff(s), null);
    assert.equal(writeHandoff(null, simulation()), false);
  });

  it("ignore un contenu absent, illisible ou modifié", () => {
    const s = store();
    for (const raw of ["", "{", "{}", JSON.stringify({ configuration: { direction: "neon" }, media: {} })]) {
      s.setItem(HANDOFF_KEY, raw);
      assert.equal(readHandoff(s), null, raw);
    }
  });

  it("préremplit des valeurs que le serveur accepte", () => {
    const prefill = prefillFromSimulation(simulation());
    assert.equal(prefill.entreprise, "Atelier Dupont");
    assert.equal(prefill.description, "Menuiserie sur mesure.");
    assert.ok(prefill.secteur.length > 0);
    const known: readonly string[] = prestationOptions;
    assert.ok(prefill.prestations.length > 0 && prefill.prestations.every((p) => known.includes(p)));
    const result = validateContactPayload({ ...prefill, nom: "Test", email: "a@example.test", simulation: simulation(), elapsedMs: 9000 });
    assert.equal(result.ok, true);
  });

  it("propose la refonte ou le développement sur mesure selon la configuration", () => {
    const refonte = simulation();
    refonte.configuration.structure.type = "refonte";
    assert.ok(prefillFromSimulation(refonte).prestations.includes("Refonte d'un site existant"));
    const specific = simulation();
    specific.configuration.structure.type = "specifique";
    assert.ok(prefillFromSimulation(specific).prestations.includes("Développement sur mesure"));
  });

  it("résume la direction, les couleurs et la structure", () => {
    const summary = describeSimulation(simulation());
    assert.match(summary.title, /^Atelier Dupont · /);
    assert.equal(summary.colors.length, 3);
    assert.deepEqual(summary.details.map(([term]) => term), ["Typographie", "Couleurs", "Type de site", "Sections", "Fonctionnalités"]);
  });
});
