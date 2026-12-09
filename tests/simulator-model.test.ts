// Simulateur : modèle de données, registres, validation et couleurs. Aucun réseau.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { defaultConfiguration, validateConfiguration, businessErrors, LIMITS } from "@/features/simulator/schemas/configuration";
import { directionRegistry, getDirection } from "@/features/simulator/config/directions";
import { industryRegistry, exampleContent, getIndustry } from "@/features/simulator/config/industries";
import { sectionRegistry, sectionIds } from "@/features/simulator/config/sections";
import { featureRegistry, isAdvancedFeature } from "@/features/simulator/config/features";
import { fontPairRegistry } from "@/features/simulator/config/fonts";
import { contrastRatio, ensureContrast, inkOn, isHexColor, mix, normalizeHex } from "@/features/simulator/utils/color";
import { contrastReports, deriveTheme } from "@/features/simulator/utils/theme";
import { resolveContent } from "@/features/simulator/utils/resolve";
import { SCHEMA_VERSION } from "@/features/simulator/types";

const valid = () => JSON.parse(JSON.stringify(defaultConfiguration()));

describe("valeurs par défaut et sérialisation", () => {
  it("la configuration par défaut est valide et versionnée", () => {
    const result = validateConfiguration(defaultConfiguration());
    assert.equal(result.ok, true);
    assert.equal(defaultConfiguration().version, SCHEMA_VERSION);
  });

  it("survit à un aller-retour JSON", () => {
    const c = defaultConfiguration();
    c.business.name = "Café Léon & Fils";
    const back = validateConfiguration(JSON.parse(JSON.stringify(c)));
    assert.equal(back.ok, true);
    if (back.ok) assert.deepEqual(back.value, c);
  });
});

describe("validation stricte de la configuration", () => {
  const cases: [string, (c: ReturnType<typeof valid>) => void][] = [
    ["clé inconnue", (c) => (c.extra = 1)],
    ["version inconnue", (c) => (c.version = 99)],
    ["secteur inconnu", (c) => (c.business.industry = "pirate")],
    ["direction inconnue", (c) => (c.direction = "neon")],
    ["couleur invalide", (c) => (c.brand.primary = "rouge")],
    ["couleur injectée", (c) => (c.brand.accent = "#fff;background:url(x)")],
    ["police inconnue", (c) => (c.brand.fontPair = "comic")],
    ["nom trop long", (c) => (c.business.name = "x".repeat(LIMITS.name + 1))],
    ["caractère de contrôle", (c) => (c.business.name = "a\u0000b")],
    ["retour à la ligne dans un champ simple", (c) => (c.business.tagline = "a\nb")],
    ["section inconnue", (c) => c.structure.sections.push("pirate")],
    ["section en double", (c) => c.structure.sections.push("services", "services")],
    ["accueil pas en tête", (c) => c.structure.sections.reverse()],
    ["fonctionnalité inconnue", (c) => c.features.push("telepathie")],
    ["trop de services", (c) => (c.content.services = Array.from({ length: 7 }, () => ({ title: "a", text: "b" })))],
    ["type de site inconnu", (c) => (c.structure.type = "empire")],
  ];
  for (const [label, mutate] of cases) {
    it(`refuse : ${label}`, () => {
      const c = valid();
      mutate(c);
      assert.equal(validateConfiguration(c).ok, false);
    });
  }

  it("refuse les valeurs qui ne sont pas des objets", () => {
    for (const v of [null, undefined, "x", 3, [], true]) assert.equal(validateConfiguration(v).ok, false);
  });

  it("tolère les accents, emoji et retours à la ligne des textes longs", () => {
    const c = valid();
    c.business.name = "Œuvres d'Éléonore — 日本 🌿";
    c.business.description = "Ligne 1\nLigne 2";
    assert.equal(validateConfiguration(c).ok, true);
  });

  it("exige un nom et, pour « autre », une activité précisée", () => {
    const c = defaultConfiguration();
    assert.ok(businessErrors(c).name);
    c.business.name = "Atelier";
    assert.deepEqual(businessErrors(c), {});
    c.business.industry = "autre";
    assert.ok(businessErrors(c).customIndustry);
  });
});

describe("registres", () => {
  it("13 profils sectoriels cohérents", () => {
    assert.equal(industryRegistry.length, 13);
    assert.equal(new Set(industryRegistry.map((i) => i.id)).size, 13);
    for (const i of industryRegistry) {
      assert.ok(i.headline && i.subheadline && i.about && i.ctaLabel, i.id);
      assert.ok(i.services.length >= 4 && i.services.length <= 6, i.id);
      assert.equal(i.defaultSections[0], "accueil", i.id);
      assert.ok(i.defaultSections.every((s) => sectionIds.includes(s)), i.id);
      assert.ok(i.suggestedFeatures.length > 0, i.id);
    }
  });

  it("les contenus d'exemple ne contiennent ni statistique, ni avis, ni certification inventés", () => {
    const text = industryRegistry.map((i) => [i.headline, i.subheadline, i.about, ...i.services.map((s) => s.title + s.text)].join(" ")).join(" ");
    assert.doesNotMatch(text, /\d+\s?%|\d+ ans|certifi|label |étoile|★|garanti|n°\s?1|meilleur/i);
  });

  it("6 directions distinctes, palettes valides, typographies connues", () => {
    assert.equal(directionRegistry.length, 6);
    const fonts = new Set(fontPairRegistry.map((f) => f.id));
    for (const d of directionRegistry) {
      assert.ok(d.palettes.length >= 3, d.id);
      assert.ok(fonts.has(d.fontPair), d.id);
      for (const p of d.palettes) assert.ok([p.primary, p.secondary, p.accent].every(isHexColor), `${d.id}/${p.id}`);
    }
    assert.equal(new Set(directionRegistry.map((d) => d.id)).size, 6);
  });

  it("sections et fonctionnalités : identifiants uniques, besoins avancés signalés", () => {
    assert.equal(new Set(sectionIds).size, sectionRegistry.length);
    assert.equal(sectionRegistry.filter((s) => s.locked).length, 1);
    assert.equal(new Set(featureRegistry.map((f) => f.id)).size, featureRegistry.length);
    for (const id of ["multilingue", "admin", "catalogue", "vente", "outil-metier", "autre-fonction"] as const) assert.equal(isAdvancedFeature(id), true, id);
    assert.equal(isAdvancedFeature("formulaire"), false);
  });

  it("le contenu d'exemple intègre nom et ville, et la saisie prime", () => {
    const c = defaultConfiguration();
    c.business.name = "Atelier Dupont";
    c.business.city = "Istres";
    const ex = exampleContent(c.business);
    assert.match(ex.subheadline, /Atelier Dupont/);
    assert.match(ex.subheadline, /à Istres/);
    const r = resolveContent(c);
    assert.equal(r.examples.headline, true);
    c.content.headline = "Mon titre";
    assert.equal(resolveContent(c).headline, "Mon titre");
    assert.equal(resolveContent(c).examples.headline, false);
    assert.equal(getIndustry("autre").id, "autre");
  });
});

describe("couleurs et contraste", () => {
  it("normalise et valide les couleurs hexadécimales", () => {
    assert.equal(normalizeHex("ABC"), "#aabbcc");
    assert.equal(normalizeHex("#D4F542"), "#d4f542");
    assert.equal(normalizeHex("zzzzzz"), null);
    assert.equal(normalizeHex("#12345"), null);
    assert.equal(isHexColor("#12345g"), false);
  });

  it("calcule le rapport de contraste WCAG", () => {
    assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
    assert.equal(contrastRatio("#777777", "#777777"), 1);
  });

  it("propose une alternative accessible proche de la couleur choisie", () => {
    for (const [fg, bg] of [["#ffff99", "#ffffff"], ["#222233", "#111111"], ["#d4f542", "#f5f4f0"], ["#888888", "#808080"]]) {
      const fixed = ensureContrast(fg, bg, 4.5);
      assert.ok(contrastRatio(fixed, bg) >= 4.5, `${fg} sur ${bg}`);
    }
    assert.equal(ensureContrast("#000000", "#ffffff"), "#000000");
    assert.ok(contrastRatio(ensureContrast("#888888", "#808080"), "#808080") >= 4.5);
  });

  it("choisit un texte lisible sur n'importe quel fond", () => {
    for (let v = 0; v <= 255; v += 15) {
      const bg = `#${[v, 255 - v, (v * 7) % 256].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
      assert.ok(contrastRatio(inkOn(bg), bg) >= 4.5, bg);
    }
    assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  });

  it("l'aperçu reste lisible pour chaque direction et chaque palette, même extrêmes", () => {
    const extremes = [
      { primary: "#ffffff", secondary: "#ffffff", accent: "#ffffff" },
      { primary: "#000000", secondary: "#000000", accent: "#000000" },
      { primary: "#777777", secondary: "#888888", accent: "#999999" },
    ];
    for (const d of directionRegistry) {
      const palettes = [...d.palettes, ...extremes];
      for (const p of palettes) {
        const t = deriveTheme(d.id, p);
        assert.ok(contrastRatio(t.ink, t.bg) >= 4.5, `${d.id} ink`);
        if (d.palettes.includes(p as never)) assert.ok(contrastRatio(t.ink, t.bg) >= 7, `${d.id} ink AAA`);
        assert.ok(contrastRatio(t.muted, t.bg) >= 4.5, `${d.id} muted`);
        assert.ok(contrastRatio(t.link, t.bg) >= 4.5, `${d.id} link`);
        assert.ok(contrastRatio(t.onPrimary, t.primary) >= 4.5, `${d.id} onPrimary`);
        assert.ok(contrastRatio(t.onAccent, t.accent) >= 4.5, `${d.id} onAccent`);
        assert.ok(contrastRatio(t.heroInk, t.heroBg) >= 4.5, `${d.id} hero`);
        assert.ok(contrastRatio(t.heroMuted, t.heroBg) >= 4.5, `${d.id} heroMuted`);
      }
    }
  });

  it("signale un contraste insuffisant et fournit une suggestion qui corrige", () => {
    const c = defaultConfiguration();
    c.direction = "minimal";
    c.brand = { ...c.brand, primary: "#fafafa", accent: "#f4f4f4", paletteId: null };
    const bad = contrastReports(c.direction, c.brand);
    assert.ok(bad.some((r) => !r.ok && r.suggestion));
    const fixed = { ...c.brand };
    for (const r of bad) if (r.suggestion) fixed[r.field] = r.suggestion;
    assert.ok(contrastReports(c.direction, fixed).every((r) => r.ok));
    assert.ok(getDirection("signature").palettes.every((p) => contrastReports("signature", { ...c.brand, ...p, paletteId: p.id }).every((r) => r.ok)));
  });
});
