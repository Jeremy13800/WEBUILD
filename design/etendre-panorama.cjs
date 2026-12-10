/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/etendre-panorama.cjs
// Prolonge le mur du panorama vers le haut avec ses propres pixels (grain et rais de lumière),
// puis le fond progressivement dans le minéral. La partie d'origine est recopiée telle quelle.
const sharp = require("sharp");
const SRC = "design/methode/methode-panorama.png";
const OUT = "public/images/methode/methode-panorama-etendu.webp";
const EXT = 600; // hauteur ajoutée
const BAND = 92; // bande de mur sans sculpture (la plus haute commence à la ligne 106)
const FADE = 350; // hauteur au-delà de laquelle il ne reste que le minéral
const SLOPE = Number(process.argv[2] ?? 1.35); // déplacement horizontal des rais par ligne
const MINERAL = [245, 244, 240];

(async () => {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const out = Buffer.alloc(W * (H + EXT) * 3);
  data.copy(out, W * EXT * 3);

  const pingpong = (v, n) => { const m = v % (2 * n - 2); return m < n ? m : 2 * n - 2 - m; };
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  // Bruit reproductible, pour casser les répétitions et le bandage des dégradés.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  for (let d = 1; d <= EXT; d++) {
    const row = EXT - d;
    const ys = pingpong(d, BAND);
    const k = smooth(d / FADE);
    // Les rais s'adoucissent en montant, comme une lumière qui s'éloigne.
    const radius = Math.min(26, Math.floor(d / 16));
    for (let x = 0; x < W; x++) {
      let xs = x + SLOPE * (d + ys);
      if (xs > W - 1) xs = W - 1 - ((xs - (W - 1)) % 160);
      const o = (row * W + x) * 3;
      const grain = (rand() - 0.5) * 3 * (1 - k);
      for (let c = 0; c < 3; c++) {
        let v = data[(ys * W + Math.round(xs)) * 3 + c];
        if (radius > 0) {
          let sum = 0;
          for (let j = -2; j <= 2; j++) sum += data[(ys * W + Math.max(0, Math.min(W - 1, Math.round(xs + (j * radius) / 2)))) * 3 + c];
          const w = Math.min(1, d / 120);
          v = v * (1 - w) + (sum / 5) * w;
        }
        out[o + c] = Math.max(0, Math.min(255, Math.round(v * (1 - k) + MINERAL[c] * k + grain)));
      }
    }
  }
  const info2 = await sharp(out, { raw: { width: W, height: H + EXT, channels: 3 } }).webp({ quality: 94, effort: 6, smartSubsample: true }).toFile(OUT);
  console.log(info2.width, info2.height, Math.round(info2.size / 1024), "Ko");
})();
