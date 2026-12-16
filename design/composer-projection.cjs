/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/composer-projection.cjs
// Visuel « La Projection » (CTA de la page Réalisations) : le ciel et la pointe de la
// grande dalle sont prolongés vers le haut, puis le haut et la gauche rejoignent le
// fond de la section. L'original n'est pas touché.
const sharp = require("sharp");

const SRC = "design/realisations/projection/decor.png";
const OUT = "public/images/realisations/";
const TOP = 150; // de quoi terminer la pointe de la dalle
const SKY = [6, 10, 17]; // fond de la section

const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pingpong = (v, n) => {
  const m = v % (2 * n - 2);
  return m < n ? m : 2 * n - 2 - m;
};
let seed = 5;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

(async () => {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const FH = H + TOP;
  const out = Buffer.alloc(W * FH * 3);
  data.copy(out, W * TOP * 3);
  const at = (x, y, c) => data[(y * W + Math.round(clamp(x, 0, W - 1))) * 3 + c];
  // Arêtes de la grande dalle, coupées par le haut du cadre : elles se rejoignent au-dessus.
  const topEdge = (x) => 6 - (x - 1480) * 0.56;
  const rightEdge = (y) => 1644.5 - y * 0.48;

  for (let d = 1; d <= TOP; d++) {
    const y = -d;
    for (let x = 0; x < W; x++) {
      const stone = clamp(y - topEdge(x) + 0.5, 0, 1) * clamp(rightEdge(y) - x + 0.5, 0, 1);
      for (let c = 0; c < 3; c++) {
        // Ciel : reflet des premières lignes, pris à côté de la dalle quand elle les occupe.
        const clear = x > 1420 && x < 1720 ? (x < 1570 ? 1420 - (x - 1420) : 1720 + (1720 - x)) : x;
        let sky = at(x > 1420 && x < 1720 ? clear : x, pingpong(d, 28), c); // au-dessus de toute arête
        // À droite de la dalle, les premières lignes restent celles du ciel d'origine.
        if (x > rightEdge(d) + 12 && x < 1720) {
          const near = smooth((d - 4) / 36);
          sky = at(x, d, c) * (1 - near) + sky * near;
        }
        // La pierre et son liseré suivent l'arête en montant : aucun cran au raccord.
        const ys = pingpong(d, 28);
        const slab = at(Math.max(1500, x - 0.48 * (d + ys)), ys, c);
        out[((TOP - d) * W + x) * 3 + c] = Math.round(clamp(sky * (1 - stone) + slab * stone + (rand() - 0.5) * 2));
      }
    }
  }

  for (let y = 0; y < FH; y++) {
    const top = smooth(y / (TOP * 0.95)); // 0 en haut : le fond
    for (let x = 0; x < W; x++) {
      const keep = top * smooth(x / 420); // et à gauche
      if (keep >= 1) continue;
      for (let c = 0; c < 3; c++) {
        const o = (y * W + x) * 3 + c;
        out[o] = Math.round(clamp(out[o] * keep + SKY[c] * (1 - keep) + (rand() - 0.5) * 1.6));
      }
    }
  }

  const full = () => sharp(out, { raw: { width: W, height: FH, channels: 3 } });
  const save = async (image, name) => {
    const res = await image.webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(OUT + name);
    console.log(name, res.width, res.height, Math.round(res.size / 1024), "Ko");
  };
  await save(full(), "projection.webp");
  // Téléphone : l'ouverture, les dalles et les rochers ; le bord gauche rejoint aussi le fond.
  const phone = await full().extract({ left: 640, top: 0, width: W - 640, height: FH }).raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < 140; x++) {
      const keep = smooth(x / 140);
      for (let c = 0; c < 3; c++) {
        const o = (y * phone.info.width + x) * 3 + c;
        phone.data[o] = Math.round(phone.data[o] * keep + SKY[c] * (1 - keep));
      }
    }
  }
  await save(sharp(phone.data, { raw: phone.info }), "projection-mobile.webp");
})();
