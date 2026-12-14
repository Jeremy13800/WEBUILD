/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/preparer-portail.cjs
// Visuels du hero « Le Portail » (page Réalisations) en WebP. La version grand écran
// est prolongée vers la gauche et vers le haut avec ses propres pixels, jusqu'à la
// couleur du fond : le décor reste continu quelle que soit la forme de la fenêtre.
// La partie d'origine est recopiée telle quelle ; les originaux ne sont pas touchés.
const sharp = require("sharp");

const SRC = "design/realisations/";
const OUT = "public/images/realisations/";
const LEFT = 600; // largeur ajoutée à gauche
const TOP = 250; // hauteur ajoutée en haut
const BAND = 340; // colonnes de gauche sans sculpture ni rocher
const SKY = 48; // lignes du haut sans sculpture
const HORIZON = 762; // en dessous : le sol
const GROUND = [9, 10, 13]; // noir du haut du visuel, repris par la feuille de style

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pingpong = (v, n) => {
  const m = v % (2 * n - 2);
  return m < n ? m : 2 * n - 2 - m;
};
// Bruit reproductible, contre le bandage des dégradés sombres.
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

async function desktop() {
  const { data, info } = await sharp(SRC + "hero-portail-desktop.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const FW = W + LEFT;
  const FH = H + TOP;
  const out = Buffer.alloc(FW * FH * 3);
  for (let y = 0; y < H; y++) data.copy(out, ((y + TOP) * FW + LEFT) * 3, y * W * 3, (y + 1) * W * 3);

  // Gauche : le ciel prolonge la moyenne de son bord, le sol se reflète.
  for (let y = 0; y < H; y++) {
    const edge = [0, 1, 2].map((c) => {
      let sum = 0;
      for (let x = 0; x < 24; x++) sum += data[(y * W + x) * 3 + c];
      return sum / 24;
    });
    const floor = smooth((y - HORIZON + 40) / 80);
    for (let d = 1; d <= LEFT; d++) {
      const o = ((y + TOP) * FW + LEFT - d) * 3;
      const xs = pingpong(d, BAND);
      const join = smooth(d / 24);
      const k = smooth((d - 240) / 340);
      const grain = (rand() - 0.5) * 2.4;
      for (let c = 0; c < 3; c++) {
        const sky = data[y * W * 3 + c] * (1 - join) + edge[c] * join;
        const v = sky * (1 - floor) + data[(y * W + xs) * 3 + c] * floor;
        out[o + c] = Math.max(0, Math.min(255, Math.round(v * (1 - k) + GROUND[c] * k + grain)));
      }
    }
  }

  // Haut : le ciel se reflète au-dessus de lui-même puis rejoint le fond.
  for (let d = 1; d <= TOP; d++) {
    const ys = TOP + pingpong(d, SKY);
    const k = smooth((d - 20) / 200);
    for (let x = 0; x < FW; x++) {
      const o = ((TOP - d) * FW + x) * 3;
      const grain = (rand() - 0.5) * 2.4;
      for (let c = 0; c < 3; c++) {
        out[o + c] = Math.max(0, Math.min(255, Math.round(out[(ys * FW + x) * 3 + c] * (1 - k) + GROUND[c] * k + grain)));
      }
    }
  }

  return sharp(out, { raw: { width: FW, height: FH, channels: 3 } });
}

async function save(image, name) {
  const info = await image.webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(OUT + name);
  console.log(name, info.width, info.height, Math.round(info.size / 1024), "Ko");
}

(async () => {
  await save(await desktop(), "portail-desktop.webp");
  await save(sharp(SRC + "hero-portail-mobile.png").removeAlpha(), "portail-mobile.webp");
})();
