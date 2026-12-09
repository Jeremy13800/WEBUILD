// Studio de création : registres de l'interface (étapes, icônes, descriptions). Aucun réseau.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { stepNumber, stepRegistry } from "@/features/simulator/config/steps";
import { STEP_COUNT } from "@/features/simulator/state/reducer";
import { industryRegistry } from "@/features/simulator/config/industries";
import { sectionRegistry, siteTypeRegistry } from "@/features/simulator/config/sections";
import { featureRegistry } from "@/features/simulator/config/features";
import { directionRegistry, directionShort } from "@/features/simulator/config/directions";
import { industryIcons } from "@/features/simulator/components/industry-icons";
import { featureIcons, sectionIcons, siteTypeIcons } from "@/features/simulator/components/icons";

describe("studio : étapes", () => {
  it("sept étapes, dans l'ordre attendu, avec titres orientés création", () => {
    assert.equal(stepRegistry.length, STEP_COUNT);
    assert.deepEqual(stepRegistry.map((s) => s.short), ["Activité", "Style", "Identité", "Contenus", "Structure", "Fonctionnalités", "Projet"]);
    assert.equal(stepRegistry[0].title, "Parlez-nous de votre activité");
    assert.equal(stepRegistry[6].title, "Votre projet prend vie.");
  });
  it("chaque étape a un nom compact, une introduction courte et un libellé d'action", () => {
    for (const s of stepRegistry) {
      assert.ok(s.name.length > 0 && s.name.length <= 24, s.id);
      assert.ok(s.intro.length > 0 && s.intro.length <= 140, `${s.id} : introduction trop longue`);
      assert.ok(s.cta.length > 0 && s.cta.length <= 28, `${s.id} : libellé d'action trop long`);
    }
  });
  it("numérotation sur deux chiffres", () => {
    assert.equal(stepNumber(0), "01");
    assert.equal(stepNumber(6), "07");
  });
});

describe("studio : icônes et descriptions", () => {
  it("chaque secteur, type de site, section et fonctionnalité a une icône", () => {
    for (const i of industryRegistry) assert.ok(industryIcons[i.id], i.id);
    for (const t of siteTypeRegistry) assert.ok(siteTypeIcons[t.id], t.id);
    for (const s of sectionRegistry) assert.ok(sectionIcons[s.id], s.id);
    for (const f of featureRegistry) assert.ok(featureIcons[f.id], f.id);
  });
  it("les 13 secteurs ont des icônes distinctes", () => {
    assert.equal(new Set(industryRegistry.map((i) => industryIcons[i.id])).size, industryRegistry.length);
  });
  it("chaque direction a une description courte", () => {
    for (const d of directionRegistry) assert.ok(directionShort[d.id] && directionShort[d.id].length <= 32, d.id);
  });
});
