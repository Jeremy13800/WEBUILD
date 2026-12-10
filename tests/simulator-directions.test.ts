import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { directionRegistry, getDirection } from "@/features/simulator/config/directions";
import { industryRegistry, getIndustry } from "@/features/simulator/config/industries";
import { intentsOf, sameIntent, secondaryCta, secondaryCtas, visibleSections } from "@/features/simulator/config/ctas";
import { defaultConfiguration } from "@/features/simulator/schemas/configuration";
import { contrastRatio, hexToRgb } from "@/features/simulator/utils/color";
import { contrastReports, deriveTheme } from "@/features/simulator/utils/theme";
import type { BrandIdentity, IndustryId, SectionId, SimulatorConfiguration } from "@/features/simulator/types";

const brandOf = (d: (typeof directionRegistry)[number], p: (typeof directionRegistry)[number]["palettes"][number]): BrandIdentity => ({ primary: p.primary, secondary: p.secondary, accent: p.accent, paletteId: p.id, fontPair: d.fontPair });
const hue = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

describe("palettes prédéfinies : contrastes réels", () => {
  const all = directionRegistry.flatMap((d) => d.palettes.map((p) => ({ d, p })));
  it("24 palettes", () => assert.equal(all.length, 24));

  it("aucune palette par défaut ne déclenche d'avertissement de contraste", () => {
    for (const { d, p } of all) {
      const bad = contrastReports(d.id, brandOf(d, p)).filter((r) => !r.ok);
      assert.deepEqual(bad, [], `${d.id}/${p.id}`);
    }
  });

  it("les couples réellement utilisés respectent WCAG 2.2 AA (texte 4,5:1, graphiques 3:1)", () => {
    for (const { d, p } of all) {
      const t = deriveTheme(d.id, brandOf(d, p));
      const id = `${d.id}/${p.id}`;
      const text: [string, string, string][] = [
        ["texte / fond", t.ink, t.bg],
        ["texte secondaire / fond", t.muted, t.bg],
        ["texte secondaire / surface", t.muted, t.surface],
        ["lien / fond", t.link, t.bg],
        ["lien / surface", t.link, t.surface],
        ["texte du bouton / couleur principale", t.onPrimary, p.primary],
        ["texte du bouton / accentuation", t.onAccent, p.accent],
        ["texte du hero / fond du hero", t.heroInk, t.heroBg],
        ["texte secondaire du hero", t.heroMuted, t.heroBg],
        ["lien du hero / fond du hero", t.heroLink, t.heroBg],
      ];
      for (const [name, fg, bg] of text) assert.ok(contrastRatio(fg, bg) >= 4.5, `${id} : ${name} = ${contrastRatio(fg, bg).toFixed(2)}`);
      // Boutons / repères tracés sur le fond (directions où l'accentuation est une ligne ou une pastille).
      if (getDirection(d.id).accentRole === "line") assert.ok(contrastRatio(p.accent, t.bg) >= 3, `${id} : accentuation / fond = ${contrastRatio(p.accent, t.bg).toFixed(2)}`);
      assert.ok(contrastRatio(p.primary, t.bg) >= 4.5, `${id} : principale / fond`);
    }
  });

  it("Editorial « Papier » : avertissement de 2,34:1 corrigé, identité crème et chaleureuse conservée", () => {
    const d = getDirection("editorial");
    const p = d.palettes.find((x) => x.id === "edi-papier")!;
    assert.equal(p.secondary, "#efe6d8", "fond crème inchangé");
    assert.equal(p.primary, "#7a1f1f", "bordeaux inchangé");
    assert.ok(Math.abs(hue(p.accent) - hue("#c79a5b")) < 6, "même teinte dorée");
    assert.ok(contrastRatio(p.accent, deriveTheme("editorial", brandOf(d, p)).bg) >= 3);
  });

  it("une combinaison personnalisée réellement problématique reste signalée (contrôle intact)", () => {
    const light = getDirection("minimal");
    const brand = { ...brandOf(light, light.palettes[0]), primary: "#f3e9a3", accent: "#eeeeee" };
    const bad = contrastReports("minimal", brand).filter((r) => !r.ok);
    assert.equal(bad.length, 2);
    assert.ok(bad.every((r) => r.suggestion && contrastRatio(r.suggestion, deriveTheme("minimal", brand).bg) >= r.needed));
    const dark = getDirection("signature");
    assert.ok(contrastReports("signature", { ...brandOf(dark, dark.palettes[0]), primary: "#2c2c2a" }).some((r) => !r.ok && r.field === "primary"));
    // L'accentuation « ligne » continue d'être contrôlée sur le fond.
    assert.ok(contrastReports("corporate", { ...brandOf(getDirection("corporate"), getDirection("corporate").palettes[0]), accent: "#e8eef3" }).some((r) => !r.ok && r.field === "accent"));
  });

  it("les teintes d'origine des palettes corrigées sont conservées (±8°)", () => {
    const originals: Record<string, string> = { "min-ocean": "#7ba3c4", "min-olive": "#9aa66f", "min-brique": "#d28b74", "edi-papier": "#c79a5b", "edi-encre": "#b98b3e", "cor-ardoise": "#1fa37a", "cor-bordeaux": "#c08a3e", "cor-teal": "#e08a2d" };
    for (const { p } of all) if (originals[p.id]) assert.ok(Math.abs(hue(p.accent) - hue(originals[p.id])) < 8, p.id);
    assert.ok(Math.abs(hue(all.find((x) => x.p.id === "imp-corail")!.p.primary) - hue("#e8452c")) < 8);
    assert.ok(Math.abs(hue(all.find((x) => x.p.id === "imp-vert")!.p.primary) - hue("#0a8a4a")) < 8);
  });
});

function withSections(industry: IndustryId, sections: SectionId[], features?: SimulatorConfiguration["features"]) {
  const c = defaultConfiguration();
  return { business: { ...c.business, industry }, structure: { ...c.structure, sections }, features: features ?? [] } as Pick<SimulatorConfiguration, "business" | "structure" | "features">;
}

describe("appels à l'action sectoriels", () => {
  it("pour chaque secteur, le bouton secondaire est complémentaire, jamais redondant, et vise une section affichée", () => {
    for (const ind of industryRegistry) {
      const c = withSections(ind.id, [...ind.defaultSections], [...ind.suggestedFeatures]);
      const sec = secondaryCta(c, ind.ctaLabel);
      assert.ok(sec, `${ind.id} : un bouton secondaire est proposé`);
      assert.ok(visibleSections(c).has(sec.section), `${ind.id} : « ${sec.label} » vise ${sec.section}`);
      assert.ok(!sameIntent(sec.label, ind.ctaLabel), `${ind.id} : « ${ind.ctaLabel} » / « ${sec.label} » font doublon`);
    }
  });

  it("restauration : « Réserver une table » + « Découvrir la carte » (plus de « Réserver » redondant)", () => {
    const ind = getIndustry("restauration");
    const sec = secondaryCta(withSections("restauration", [...ind.defaultSections], [...ind.suggestedFeatures]), ind.ctaLabel);
    assert.equal(ind.ctaLabel, "Réserver une table");
    assert.equal(sec?.label, "Découvrir la carte");
    assert.ok(sameIntent("Réserver", "Réserver une table"));
  });

  it("exemples de la mission", () => {
    const pair = (id: IndustryId, ...added: SectionId[]) => {
      const ind = getIndustry(id);
      return [ind.ctaLabel, secondaryCta(withSections(id, [...ind.defaultSections, ...added], [...ind.suggestedFeatures]), ind.ctaLabel)?.label];
    };
    assert.deepEqual(pair("artisanat"), ["Demander un devis", "Découvrir nos services"]);
    assert.deepEqual(pair("sport"), ["Réserver une séance", "Découvrir les programmes"]);
    // Par défaut, le bouton vise une section présente ; la section sectorielle activée, il la vise.
    assert.deepEqual(pair("photo"), ["Discuter de mon projet", "Découvrir les prestations"]);
    assert.deepEqual(pair("photo", "realisations"), ["Discuter de mon projet", "Voir le portfolio"]);
    assert.deepEqual(pair("auto"), ["Demander un devis", "Découvrir l'atelier"]);
    assert.deepEqual(pair("auto", "realisations"), ["Demander un devis", "Découvrir les véhicules"]);
    assert.deepEqual(pair("tourisme", "galerie"), ["Vérifier les disponibilités", "Découvrir le lieu"]);
    assert.deepEqual(pair("tourisme", "realisations"), ["Vérifier les disponibilités", "Découvrir les hébergements"]);
    assert.deepEqual(pair("immobilier"), ["Parler de mon projet", "Découvrir nos services"]);
    assert.deepEqual(pair("immobilier", "realisations"), ["Parler de mon projet", "Découvrir les biens"]);
  });

  it("jamais de bouton vers une section absente", () => {
    for (const ind of industryRegistry) {
      const none = withSections(ind.id, ["accueil"]);
      assert.equal(secondaryCta(none, ind.ctaLabel), null, `${ind.id} : site réduit à l'accueil`);
      const onlyContact = withSections(ind.id, ["accueil", "contact"]);
      const sec = secondaryCta(onlyContact, ind.ctaLabel);
      if (sec) assert.equal(sec.section, "contact");
    }
    // Une fonctionnalité qui ajoute une section la rend disponible.
    const photo = withSections("photo", ["accueil", "contact"], ["portfolio"]);
    assert.equal(secondaryCta(photo, "Discuter de mon projet")?.label, "Voir le portfolio");
  });

  it("le texte saisi par le visiteur n'est jamais remplacé : seul le bouton secondaire s'adapte", () => {
    const ind = getIndustry("restauration");
    const c = withSections("restauration", [...ind.defaultSections], [...ind.suggestedFeatures]);
    for (const custom of ["Réserver", "Réservez votre table", "Venez dîner", "Contactez-nous"]) {
      const sec = secondaryCta(c, custom);
      assert.ok(sec, custom);
      assert.ok(!sameIntent(sec.label, custom), `${custom} / ${sec.label}`);
    }
  });

  it("tous les libellés sont distincts de leur bouton principal et du libellé d'intention vide", () => {
    for (const [id, list] of Object.entries(secondaryCtas)) for (const c of list) assert.ok(c.label.length > 3 && intentsOf(c.label) !== null, `${id} : ${c.label}`);
  });
});
