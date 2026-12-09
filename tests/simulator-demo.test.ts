// Démonstration de l'introduction : données fictives, validité et séquence.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BUILD_ROWS, CYCLE_MS, DEMO_UNIVERSES, PRE_AUTO_MS, PRE_MANUAL_MS, buildStep } from "@/features/simulator/demo/demo-data";
import { validateConfiguration } from "@/features/simulator/schemas/configuration";
import { contrastReports } from "@/features/simulator/utils/theme";

describe("démonstration : univers", () => {
  it("expose trois univers fictifs distincts", () => {
    assert.equal(DEMO_UNIVERSES.length, 3);
    assert.deepEqual(DEMO_UNIVERSES.map((u) => u.name), ["Atelier Horizon", "Maison Sienne", "Studio Éclipse"]);
    assert.equal(new Set(DEMO_UNIVERSES.map((u) => u.config.direction)).size, 3);
  });
  it("chaque configuration est valide pour le vrai moteur (rien que l'outil ne sache produire)", () => {
    for (const u of DEMO_UNIVERSES) {
      const r = validateConfiguration(u.config);
      assert.equal(r.ok, true, u.name);
    }
  });
  it("aucun avis, certification ni fonctionnalité flottante dans la démonstration", () => {
    for (const u of DEMO_UNIVERSES) {
      assert.deepEqual(u.config.features, []);
      assert.ok(!JSON.stringify(u.config).match(/certifi|avis client|étoile|garantie/i));
    }
  });
  it("les couleurs de la démonstration passent les contrôles de contraste du configurateur", () => {
    for (const u of DEMO_UNIVERSES) {
      for (const r of contrastReports(u.config.direction, u.config.brand)) assert.equal(r.ok, true, `${u.name}: ${r.pair} (${r.ratio})`);
    }
  });
});

describe("démonstration : séquence", () => {
  it("un univers dure 6 à 8 s et la préparation tient dans le cycle", () => {
    assert.ok(CYCLE_MS >= 6000 && CYCLE_MS <= 8000);
    assert.ok(PRE_AUTO_MS < CYCLE_MS - 3000, "au moins 3 s de lecture sans préparation");
    assert.ok(PRE_MANUAL_MS <= PRE_AUTO_MS);
  });
  it("buildStep parcourt les lignes du panneau dans l'ordre et reste borné", () => {
    assert.equal(buildStep(-1), 0);
    assert.equal(buildStep(0), 0);
    let last = 0;
    for (let p = 0; p <= 1; p += 0.05) {
      const s = buildStep(p);
      assert.ok(s >= last && s < BUILD_ROWS);
      last = s;
    }
    assert.equal(buildStep(1), BUILD_ROWS - 1);
  });
});

import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { demoPhotoFor, demoPhotos } from "@/features/simulator/config/demo-photos";
import { industryRegistry } from "@/features/simulator/config/industries";

describe("visuels sectoriels de démonstration", () => {
  it("les trois visuels d'origine restent associés à leur secteur ; chaque secteur dispose d'un visuel", () => {
    assert.equal(demoPhotoFor("artisanat")?.id, "atelier-horizon");
    assert.equal(demoPhotoFor("restauration")?.id, "maison-sienne");
    assert.equal(demoPhotoFor("photo")?.id, "studio-eclipse");
    for (const i of industryRegistry) assert.ok(demoPhotoFor(i.id), i.id);
  });
  it("les fichiers WebP existent, sont légers (≤ 250 Ko) et leurs variantes 800 px plus légères", () => {
    for (const p of demoPhotos) {
      for (const url of [p.src, p.srcSmall]) {
        const file = join(process.cwd(), "public", url);
        assert.ok(existsSync(file), url);
        assert.ok(url.endsWith(".webp"), url);
        assert.ok(statSync(file).size <= 250 * 1024, `${url} : ${statSync(file).size} octets`);
      }
      assert.ok(statSync(join(process.cwd(), "public", p.srcSmall)).size < statSync(join(process.cwd(), "public", p.src)).size);
    }
  });
  it("les univers de démonstration utilisent les visuels de leur secteur et des domaines .example", () => {
    for (const u of DEMO_UNIVERSES) {
      assert.ok(u.photo, u.name);
      assert.match(u.domain, /\.example$/);
    }
  });
});
