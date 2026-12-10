// Simulateur : état (réducteur), sauvegarde locale facultative, médias. Aucun réseau.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { initialState, reducer, normalizeSections, STEP_COUNT } from "@/features/simulator/state/reducer";
import type { SimulatorAction, SimulatorState } from "@/features/simulator/state/reducer";
import { STORAGE_KEY, clearSaved, loadSaved, save } from "@/features/simulator/state/persistence";
import { checkImageFile, fitWithin, sniffImageType, MEDIA_LIMITS } from "@/features/simulator/utils/media";
import { validateConfiguration } from "@/features/simulator/schemas/configuration";
import { getDirection } from "@/features/simulator/config/directions";
import { getIndustry, industryRegistry } from "@/features/simulator/config/industries";
import type { MediaAsset } from "@/features/simulator/types";

const run = (state: SimulatorState, ...actions: SimulatorAction[]) => actions.reduce(reducer, state);
const asset = (id: string): MediaAsset => ({ id, kind: "extra", name: `${id}.webp`, width: 10, height: 10, url: `blob:${id}` });

describe("réducteur du simulateur", () => {
  it("change de secteur : sections et fonctionnalités suivent, les textes saisis restent", () => {
    let s = run(initialState(), { type: "business", patch: { name: "Chez Léon", tagline: "Depuis toujours" } });
    s = run(s, { type: "content", patch: { headline: "Mon titre" } }, { type: "industry", industry: "restauration" });
    assert.equal(s.config.business.industry, "restauration");
    assert.deepEqual(s.config.structure.sections, normalizeSections([...getIndustry("restauration").defaultSections]));
    assert.deepEqual(s.config.features, [...getIndustry("restauration").suggestedFeatures]);
    assert.equal(s.config.business.name, "Chez Léon");
    assert.equal(s.config.content.headline, "Mon titre");
  });

  it("configuration initiale : aucune section ni fonctionnalité qui afficherait un bloc vide", () => {
    const needContent = ["realisations", "galerie", "equipe", "avis", "tarifs", "faq", "actualites", "infos"];
    for (const ind of industryRegistry) {
      assert.deepEqual(ind.defaultSections, ["accueil", "presentation", "services", "contact"], ind.id);
      for (const f of ["galerie-photo", "portfolio", "blog", "catalogue", "vente"] as const) assert.ok(!ind.suggestedFeatures.includes(f), `${ind.id} : ${f}`);
    }
    assert.ok(!initialState().config.structure.sections.some((s) => needContent.includes(s)));
  });

  it("changer de secteur ne retire jamais les sections ni les fonctionnalités choisies", () => {
    const s = run(initialState(), { type: "toggleSection", id: "galerie" }, { type: "toggleFeature", id: "blog" });
    const next = run(s, { type: "industry", industry: "restauration" });
    assert.deepEqual(next.config.structure.sections, s.config.structure.sections);
    assert.deepEqual(next.config.features, s.config.features);
  });

  it("une section ajoutée se place avant « Contact » quand il ferme la page", () => {
    const s = run(initialState(), { type: "toggleSection", id: "avis" });
    assert.deepEqual(s.config.structure.sections, ["accueil", "presentation", "services", "avis", "contact"]);
  });

  it("change de direction à répétition sans perdre les informations", () => {
    let s = run(initialState(), { type: "business", patch: { name: "Atelier" } }, { type: "content", patch: { about: "À propos" } });
    for (const d of ["minimal", "editorial", "impact", "naturel", "corporate", "signature", "impact"] as const) {
      s = run(s, { type: "direction", direction: d });
      assert.equal(s.config.direction, d);
      assert.equal(s.config.business.name, "Atelier");
      assert.equal(s.config.content.about, "À propos");
      assert.equal(s.config.brand.paletteId, getDirection(d).palettes[0].id);
      assert.equal(s.config.brand.fontPair, getDirection(d).fontPair);
    }
  });

  it("conserve une palette personnalisée et une typographie choisie lors d'un changement de direction", () => {
    let s = run(initialState(), { type: "brand", patch: { primary: "#123456" } }, { type: "brand", patch: { fontPair: "classique", paletteId: null } });
    s = run(s, { type: "direction", direction: "corporate" });
    assert.equal(s.config.brand.primary, "#123456");
    assert.equal(s.config.brand.paletteId, null);
    assert.equal(s.config.brand.fontPair, "classique");
  });

  it("applique une palette puis la réinitialise", () => {
    const palette = getDirection("signature").palettes[1];
    let s = run(initialState(), { type: "palette", id: palette.id });
    assert.equal(s.config.brand.primary, palette.primary);
    s = run(s, { type: "brand", patch: { accent: "#000000" } });
    assert.equal(s.config.brand.paletteId, null);
    s = run(s, { type: "resetPalette" });
    assert.equal(s.config.brand.paletteId, getDirection("signature").palettes[0].id);
    assert.equal(run(s, { type: "palette", id: "inconnue" }), s);
  });

  it("active, désactive et réordonne les sections ; « accueil » reste verrouillé en tête", () => {
    let s = initialState();
    s = run(s, { type: "toggleSection", id: "accueil" });
    assert.equal(s.config.structure.sections[0], "accueil");
    s = run(s, { type: "toggleSection", id: "faq" });
    assert.ok(s.config.structure.sections.includes("faq"));
    const idx = s.config.structure.sections.indexOf("faq");
    s = run(s, { type: "moveSection", id: "faq", delta: -1 });
    assert.equal(s.config.structure.sections.indexOf("faq"), idx - 1);
    // Impossible de dépasser « accueil » ou la fin de liste.
    const first = s.config.structure.sections[1];
    assert.equal(run(s, { type: "moveSection", id: first, delta: -1 }), s);
    const last = s.config.structure.sections.at(-1)!;
    assert.equal(run(s, { type: "moveSection", id: last, delta: 1 }), s);
    assert.equal(run(s, { type: "moveSection", id: "accueil", delta: 1 }), s);
    s = run(s, { type: "toggleSection", id: "faq" });
    assert.ok(!s.config.structure.sections.includes("faq"));
  });

  it("supporte la suppression de toutes les sections facultatives", () => {
    let s = initialState();
    for (const id of [...s.config.structure.sections]) s = run(s, { type: "toggleSection", id });
    assert.deepEqual(s.config.structure.sections, ["accueil"]);
    assert.equal(validateConfiguration(s.config).ok, true);
  });

  it("enregistre les fonctionnalités et supporte de nombreux choix", () => {
    let s = initialState();
    s = run(s, ...(["multilingue", "admin", "catalogue", "vente", "outil-metier", "autre-fonction", "blog", "videos"] as const).map((id) => ({ type: "toggleFeature", id }) as const));
    for (const id of ["multilingue", "vente", "videos"]) assert.ok(s.config.features.includes(id as never));
    s = run(s, { type: "toggleFeature", id: "vente" });
    assert.ok(!s.config.features.includes("vente"));
    assert.equal(validateConfiguration(s.config).ok, true);
  });

  it("navigue entre les étapes sans sortir des bornes et mémorise les étapes visitées", () => {
    let s = run(initialState(), { type: "step", step: 99 });
    assert.equal(s.step, STEP_COUNT - 1);
    s = run(s, { type: "step", step: -4 });
    assert.equal(s.step, 0);
    s = run(s, { type: "step", step: 3 }, { type: "step", step: 1 });
    assert.deepEqual([...s.visited].sort(), [0, 1, 3, STEP_COUNT - 1].sort());
    assert.equal(s.config.business.name, "");
  });

  it("limite à six photographies complémentaires et gère remplacement et suppression", () => {
    let s = initialState();
    for (let i = 0; i < 9; i++) s = run(s, { type: "addExtra", asset: asset(`p${i}`) });
    assert.equal(s.media.extras.length, 6);
    s = run(s, { type: "replaceExtra", id: "p2", asset: asset("neuf") }, { type: "removeExtra", id: "p0" });
    assert.equal(s.media.extras.length, 5);
    assert.ok(s.media.extras.some((m) => m.id === "neuf"));
    assert.ok(!s.media.extras.some((m) => m.id === "p0" || m.id === "p2"));
  });

  it("change de format d'écran sans toucher à la configuration", () => {
    const s = initialState();
    const t = run(s, { type: "device", device: "mobile" });
    assert.equal(t.device, "mobile");
    assert.equal(t.config, s.config);
  });

  it("se réinitialise entièrement", () => {
    let s = run(initialState(), { type: "business", patch: { name: "X" } }, { type: "setLogo", asset: asset("l") }, { type: "step", step: 4 }, { type: "device", device: "tablet" });
    s = run(s, { type: "reset" });
    assert.deepEqual(s, initialState());
  });
});

describe("sauvegarde locale facultative", () => {
  const memory = () => {
    const store = new Map<string, string>();
    return { store, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  };

  it("n'enregistre que la configuration textuelle : ni média, ni coordonnées", () => {
    const m = memory();
    const s = run(initialState(), { type: "business", patch: { name: "Atelier" } }, { type: "setLogo", asset: asset("logo") }, { type: "addExtra", asset: asset("photo") });
    assert.equal(save(m, s.config), true);
    const raw = m.store.get(STORAGE_KEY)!;
    assert.doesNotMatch(raw, /blob:|"email"|"phone"|"logo"|@/i);
    assert.equal(loadSaved(m)?.business.name, "Atelier");
  });

  it("ignore une sauvegarde altérée ou invalide", () => {
    const m = memory();
    m.store.set(STORAGE_KEY, "{pas du json");
    assert.equal(loadSaved(m), null);
    m.store.set(STORAGE_KEY, JSON.stringify({ version: 1, business: {} }));
    assert.equal(loadSaved(m), null);
    assert.equal(loadSaved(null), null);
  });

  it("s'efface simplement et tolère un stockage indisponible", () => {
    const m = memory();
    save(m, initialState().config);
    clearSaved(m);
    assert.equal(loadSaved(m), null);
    assert.equal(save(null, initialState().config), false);
    assert.doesNotThrow(() => clearSaved({ removeItem: () => { throw new Error("quota"); } }));
  });
});

describe("fichiers d'images", () => {
  const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]);
  const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const WEBP = Uint8Array.from([...Buffer.from("RIFF"), 1, 0, 0, 0, ...Buffer.from("WEBP")]);
  const SVG = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
  const EXE = Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0]);

  it("reconnaît le vrai type d'après les premiers octets", () => {
    assert.equal(sniffImageType(JPEG), "image/jpeg");
    assert.equal(sniffImageType(PNG), "image/png");
    assert.equal(sniffImageType(WEBP), "image/webp");
    assert.equal(sniffImageType(SVG), null);
    assert.equal(sniffImageType(EXE), null);
    assert.equal(sniffImageType(new Uint8Array()), null);
  });

  it("accepte JPEG, PNG, WebP corrects", () => {
    assert.deepEqual(checkImageFile({ name: "a.jpg", size: 1000, type: "image/jpeg" }, JPEG), { ok: true, type: "image/jpeg" });
    assert.equal(checkImageFile({ name: "a.png", size: 1000, type: "image/png" }, PNG).ok, true);
    assert.equal(checkImageFile({ name: "a.webp", size: 1000, type: "image/webp" }, WEBP).ok, true);
  });

  it("refuse SVG, exécutables, fichiers vides, trop lourds ou au type falsifié", () => {
    assert.equal(checkImageFile({ name: "x.svg", size: 100, type: "image/svg+xml" }, SVG).ok, false);
    assert.equal(checkImageFile({ name: "x.png", size: 100, type: "image/png" }, SVG).ok, false);
    assert.equal(checkImageFile({ name: "virus.jpg", size: 100, type: "image/jpeg" }, EXE).ok, false);
    assert.equal(checkImageFile({ name: "x.jpg", size: 0, type: "image/jpeg" }, JPEG).ok, false);
    assert.equal(checkImageFile({ name: "gros.jpg", size: MEDIA_LIMITS.maxBytes + 1, type: "image/jpeg" }, JPEG).ok, false);
    assert.equal(checkImageFile({ name: "faux.jpg", size: 100, type: "image/jpeg" }, PNG).ok, false);
  });

  it("redimensionne en conservant les proportions, sans agrandir", () => {
    assert.deepEqual(fitWithin(4000, 2000, 1000), { width: 1000, height: 500 });
    assert.deepEqual(fitWithin(500, 800, 1800), { width: 500, height: 800 });
    assert.deepEqual(fitWithin(10000, 1, 1000), { width: 1000, height: 1 });
  });
});
