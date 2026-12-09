import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { demoPhotoFor, demoPhotos } from "@/features/simulator/config/demo-photos";
import { industryRegistry } from "@/features/simulator/config/industries";

const PUBLIC = join(process.cwd(), "public");
const pct = (v: string) => {
  const m = /^(\d+(?:\.\d+)?)%$/.exec(v);
  return m ? Number(m[1]) : NaN;
};

describe("bibliothèque photographique sectorielle", () => {
  it("couvre les treize secteurs, un visuel distinct par secteur", () => {
    assert.equal(industryRegistry.length, 13);
    assert.equal(demoPhotos.length, 13);
    assert.equal(new Set(demoPhotos.map((p) => p.id)).size, 13);
    assert.equal(new Set(demoPhotos.map((p) => p.industry)).size, 13);
    for (const i of industryRegistry) assert.equal(demoPhotoFor(i.id)?.id, demoPhotos.find((p) => p.industry === i.id)?.id, i.id);
  });

  it("associe chaque secteur à la bonne photographie", () => {
    const expected = {
      artisanat: "atelier-horizon",
      commerce: "commerce",
      restauration: "maison-sienne",
      immobilier: "immobilier",
      beaute: "beaute-bien-etre",
      sport: "sport-coaching",
      photo: "studio-eclipse",
      tourisme: "tourisme-hebergement",
      conseil: "conseil-services",
      sante: "sante-professions-liberales",
      auto: "automobile",
      associations: "associations",
      autre: "autre-activite",
    } as const;
    for (const [industry, id] of Object.entries(expected)) assert.equal(demoPhotoFor(industry as keyof typeof expected)?.id, id, industry);
  });

  it("chaque visuel est identifié comme illustration générée par IA, décrit et cadré", () => {
    for (const p of demoPhotos) {
      assert.equal(p.aiGenerated, true, p.id);
      assert.ok(p.label.length >= 15, p.id);
      for (const v of [p.focus.x, p.focus.y]) {
        const n = pct(v);
        assert.ok(n >= 0 && n <= 100, `${p.id} : point focal ${v}`);
      }
      assert.equal(p.src, `/images/simulator/demo/${p.id}.webp`);
      assert.equal(p.srcSmall, `/images/simulator/demo/${p.id}-800.webp`);
    }
  });

  it("les WebP existent, aux bonnes dimensions, sans métadonnées, dans les budgets de poids", async () => {
    for (const p of demoPhotos) {
      for (const [url, w, h, max] of [
        [p.src, 1600, 900, 250 * 1024],
        [p.srcSmall, 800, 450, 100 * 1024],
      ] as const) {
        const file = join(PUBLIC, url);
        assert.ok(existsSync(file), url);
        const meta = await sharp(file).metadata();
        assert.equal(meta.format, "webp", url);
        assert.equal(meta.width, w, url);
        assert.equal(meta.height, h, url);
        assert.equal(meta.exif, undefined, `${url} : EXIF`);
        assert.equal(meta.xmp, undefined, `${url} : XMP`);
        assert.ok(statSync(file).size <= max, `${url} : ${statSync(file).size} octets`);
      }
    }
  });

  it("aucune source PNG ne reste publique ni n'est référencée par le code", () => {
    assert.deepEqual(readdirSync(join(PUBLIC, "images")).filter((f) => f.endsWith(".png")), []);
    const names = demoPhotos.map((p) => p.id);
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.(tsx?|css|mjs)$/.test(e.name) ? [join(dir, e.name)] : []));
    for (const file of walk(join(process.cwd(), "src"))) {
      const text = readFileSync(file, "utf8");
      for (const n of names) assert.ok(!text.includes(`${n}.png`), `${file} référence ${n}.png`);
    }
  });
});
