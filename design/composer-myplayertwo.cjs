/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/composer-myplayertwo.cjs
// Compose le visuel « L'Immersion » : les captures du vrai site sont projetées dans
// les écrans du décor, puis le décor est prolongé avec ses propres pixels (les
// monolithes vers le haut, leur reflet au sol vers le bas, la nuit sur les côtés).
// Pour actualiser les captures : design/realisations/myplayertwo/capturer.mjs.
const sharp = require("sharp");

const SRC = "design/realisations/myplayertwo/";
const OUT = "public/images/realisations/";
const K = 1.25; // agrandissement du décor : les captures restent nettes sur écran dense
const TOP = 210; // hauteur ajoutée en haut : la section a la stature de celle d'Auprodio
const BOTTOM = 100; // reflet ajouté en bas
const SIDE = 678; // décor ajouté de chaque côté au-delà de 1920 px

// Dalle de chaque écran, en pixels du décor : haut-gauche, haut-droit, bas-droit, bas-gauche.
const LAPTOP = { quad: [[956.5, 236.5], [1555, 226], [1511.5, 589], [930, 582]], radius: 7 };
const PHONE = { quad: [[1527.5, 323.5], [1680.5, 322.5], [1678.5, 660], [1525.5, 660]], radius: 22 };
// Contour du téléphone : il passe devant le portable.
const BODY = { x0: 1518.5, y0: 313, x1: 1694, y1: 669, r: 31 };
const NOTCH = { x0: 1568, y0: 300, x1: 1640, y1: 338, r: 11 };
const STATUS = 44; // bande sous l'encoche, en points du téléphone (390 de large)

const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pingpong = (v, n) => {
  const m = v % (2 * n - 2);
  return m < n ? m : 2 * n - 2 - m;
};
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Distance (positive à l'intérieur) au bord d'un rectangle aux coins arrondis. */
function inside(x, y, w, h, r) {
  const qx = Math.abs(x - w / 2) - (w / 2 - r);
  const qy = Math.abs(y - h / 2) - (h / 2 - r);
  return r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
}
const within = (box) => (x, y) => inside(x - box.x0, y - box.y0, box.x1 - box.x0, box.y1 - box.y0, box.r) > 0;

/** Homographie qui envoie le quadrilatère `quad` sur le carré unité. */
function toUnit(quad) {
  const unit = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const A = [];
  quad.forEach(([x, y], i) => {
    const [u, v] = unit[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let col = 0; col < 8; col++) {
    let p = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(A[r][col]) > Math.abs(A[p][col])) p = r;
    [A[col], A[p]] = [A[p], A[col]];
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let k = col; k < 9; k++) A[r][k] -= f * A[col][k];
    }
  }
  const h = A.map((row, i) => row[8] / row[i]);
  return (x, y) => {
    const w = h[6] * x + h[7] * y + 1;
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };
}

/** Projette une capture dans un écran, en gardant les reflets de la dalle. */
function project(canvas, CW, screen, shot, hidden) {
  const quad = screen.quad.map(([x, y]) => [x * K, y * K]);
  const map = toUnit(quad);
  const side = (a, b) => Math.hypot(quad[b][0] - quad[a][0], quad[b][1] - quad[a][1]);
  const width = (side(0, 1) + side(3, 2)) / 2;
  const height = (side(0, 3) + side(1, 2)) / 2;
  const radius = screen.radius * K;
  const xs = quad.map((p) => p[0]);
  const ys = quad.map((p) => p[1]);
  const { data, info } = shot;
  const sample = (u, v, c) => {
    const x = clamp(u * info.width - 0.5, 0, info.width - 1);
    const y = clamp(v * info.height - 0.5, 0, info.height - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, info.width - 1), y1 = Math.min(y0 + 1, info.height - 1);
    const fx = x - x0, fy = y - y0;
    const at = (i, j) => data[(j * info.width + i) * 3 + c];
    return (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) + (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy;
  };
  const S = 3; // suréchantillonnage des bords
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
    for (let px = Math.floor(Math.min(...xs)); px <= Math.ceil(Math.max(...xs)); px++) {
      let cover = 0;
      const sum = [0, 0, 0];
      for (let i = 0; i < S; i++) {
        for (let j = 0; j < S; j++) {
          const x = px + (i + 0.5) / S, y = py + (j + 0.5) / S;
          const [u, v] = map(x, y);
          if (inside(u * width, v * height, width, height, radius) <= 0 || hidden?.(x / K, y / K)) continue;
          cover++;
          for (let c = 0; c < 3; c++) sum[c] += sample(u, v, c);
        }
      }
      if (!cover) continue;
      const a = cover / (S * S);
      const o = (py * CW + px) * 3;
      for (let c = 0; c < 3; c++) {
        const glass = canvas[o + c] * 0.3;
        const lit = 255 - ((255 - sum[c] / cover) * (255 - glass)) / 255;
        canvas[o + c] = Math.round(canvas[o + c] * (1 - a) + lit * a);
      }
    }
  }
}

/** Prolonge vers le haut (arêtes des monolithes) et vers le bas (reflet au sol). */
function extendVertically(data, W, H) {
  const FH = H + TOP + BOTTOM;
  const out = Buffer.alloc(W * FH * 3);
  data.copy(out, W * TOP * 3);
  const at = (x, y, c) => data[(y * W + Math.round(clamp(x, 0, W - 1))) * 3 + c];
  // La nuit du haut : teinte du coin supérieur gauche.
  const night = [0, 1, 2].map((c) => {
    let sum = 0;
    for (let x = 0; x < 200; x++) sum += at(x, 4, c);
    return sum / 200;
  });
  // Inclinaison des arêtes, de la dalle de gauche au bloc de droite.
  const lean = (x) => (x < 950 ? 0.25 : x < 1100 ? 0.25 - ((x - 950) / 150) * 0.13 : x < 1450 ? 0.12 + ((x - 1100) / 350) * 0.05 : 0.17);
  const blurred = (x, y, r, c) => {
    let sum = 0;
    for (let j = -r; j <= r; j++) sum += at(x + j, y, c);
    return sum / (2 * r + 1);
  };

  for (let d = 1; d <= TOP; d++) {
    const ys = pingpong(d, 40);
    const fade = smooth((d - 30) / 170);
    const r = Math.floor(d / 26);
    for (let x = 0; x < W; x++) {
      const sx = x - lean(x) * (d + ys);
      for (let c = 0; c < 3; c++) {
        const v = blurred(sx, ys, r, c) * (1 - fade) + night[c] * fade + (rand() - 0.5) * 2.4;
        out[((TOP - d) * W + x) * 3 + c] = Math.round(clamp(v));
      }
    }
  }
  for (let d = 1; d <= BOTTOM; d++) {
    const ys = H - 1 - Math.min(H - 1, d);
    const fade = smooth(d / (BOTTOM * 1.15));
    const r = 1 + Math.floor(d / 14);
    for (let x = 0; x < W; x++) {
      for (let c = 0; c < 3; c++) {
        const v = blurred(x, ys, r, c) * (1 - 0.8 * fade) + night[c] * 0.6 * fade + (rand() - 0.5) * 2.4;
        out[((TOP + H - 1 + d) * W + x) * 3 + c] = Math.round(clamp(v));
      }
    }
  }
  return out;
}

/**
 * Très grand écran : la nuit se prolonge de chaque côté. Les rochers de droite
 * retombent en pente et s'enfoncent dans l'ombre.
 */
async function widen(canvas, CW, CH) {
  const L = Math.round(SIDE * K);
  const W = CW + 2 * L;
  const out = Buffer.alloc(W * CH * 3);
  const soft = await sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } }).blur(38).raw().toBuffer();
  // Couleur de fuite, ligne par ligne : le bord gauche, resté nu.
  const night = Array.from({ length: CH }, (_, y) =>
    [0, 1, 2].map((c) => {
      let sum = 0;
      for (let x = 0; x < 80; x++) sum += soft[(y * CW + x) * 3 + c];
      return sum / 80;
    }),
  );
  const rocks = (TOP + 340) * K;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) for (let c = 0; c < 3; c++) out[(y * W + x + L) * 3 + c] = canvas[(y * CW + x) * 3 + c];
  for (let d = 1; d <= L; d++) {
    const fade = smooth(d / (L * 0.72));
    const blur = smooth(d / (L * 0.3));
    const mirror = pingpong(d, Math.round(600 * K));
    for (const right of [false, true]) {
      const x = right ? L + CW - 1 + d : L - d;
      const sx = right ? CW - 1 - mirror : mirror;
      for (let y = 0; y < CH; y++) {
        // À droite, sous la ligne des rochers, le décor glisse vers le bas en s'éloignant.
        const slope = right && y > rocks ? Math.min(y - rocks, d * 0.8) : 0;
        const o = (Math.round(y - slope) * CW + sx) * 3;
        for (let c = 0; c < 3; c++) {
          const v = (canvas[o + c] * (1 - blur) + soft[o + c] * blur) * (1 - fade) + night[y][c] * fade + (rand() - 0.5) * 2.4;
          out[(y * W + x) * 3 + c] = Math.round(clamp(v));
        }
      }
    }
  }
  return sharp(out, { raw: { width: W, height: CH, channels: 3 } });
}

/** Fond le haut et le bas d'un cadrage (parts de sa hauteur) dans la couleur de la section. */
async function intoNight(image, top, bottom) {
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const night = [2, 8, 26];
  for (let y = 0; y < info.height; y++) {
    const t = y / info.height;
    const keep = Math.min(top ? smooth(t / top) : 1, bottom ? smooth((1 - t) / bottom) : 1);
    if (keep >= 1) continue;
    for (let x = 0; x < info.width; x++) {
      for (let c = 0; c < 3; c++) {
        const o = (y * info.width + x) * 3 + c;
        data[o] = Math.round(clamp(data[o] * keep + night[c] * (1 - keep) + (rand() - 0.5) * 2));
      }
    }
  }
  return sharp(data, { raw: info });
}

(async () => {
  const { data, info } = await sharp(SRC + "decor.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const DW = Math.round(W * K), DH = Math.round(H * K);
  const scene = await sharp(data, { raw: { width: W, height: H, channels: 3 } }).resize(DW, DH, { kernel: "lanczos3" }).raw().toBuffer();

  // Captures ramenées à environ deux fois leur taille finale avant projection.
  const laptopShot = await sharp(SRC + "ecran-ordinateur.png").removeAlpha().resize({ width: 1500 }).raw().toBuffer({ resolveWithObject: true });
  const phone = await sharp(SRC + "ecran-telephone.png").removeAlpha().resize({ width: 468 }).png().toBuffer();
  const top = Math.round((STATUS * 468) / 390);
  const phoneShot = await sharp(phone).extend({ top, extendWith: "copy" }).raw().toBuffer({ resolveWithObject: true });
  project(scene, DW, LAPTOP, laptopShot, within(BODY));
  project(scene, DW, PHONE, phoneShot, within(NOTCH));

  // L'extension se fait aux dimensions d'origine, écrans compris, puis l'image est ragrandie.
  const small = await sharp(scene, { raw: { width: DW, height: DH, channels: 3 } }).resize(W, H).raw().toBuffer();
  const extended = extendVertically(small, W, H);
  const CW = DW, CH = Math.round((H + TOP + BOTTOM) * K);
  const canvas = await sharp(extended, { raw: { width: W, height: H + TOP + BOTTOM, channels: 3 } }).resize(CW, CH, { kernel: "lanczos3" }).raw().toBuffer();
  // La partie photographiée reprend sa version pleine définition.
  scene.copy(canvas, Math.round(TOP * K) * CW * 3, 0, Math.floor(H * K - 2) * CW * 3);

  const full = () => sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } });
  const save = async (image, name) => {
    const out = await image.webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(OUT + name);
    console.log(name, out.width, out.height, Math.round(out.size / 1024), "Ko");
  };
  const box = (x, y, w, h) => ({ left: Math.round(x * K), top: Math.round(y * K), width: Math.round(w * K), height: Math.round(h * K) });
  await save(full(), "myplayertwo-immersion.webp");
  const ultra = await (await widen(canvas, CW, CH)).png().toBuffer();
  await save(sharp(ultra).resize({ width: 3840 }), "myplayertwo-immersion-ultra.webp");
  // Tablette : sans la nuit de gauche. Téléphone : les deux appareils et leur socle.
  await save(await intoNight(full().extract(box(600, 0, 1433, H + TOP + BOTTOM)), 0, 0.08), "myplayertwo-immersion-tablette.webp");
  await save(await intoNight(full().extract(box(870, TOP - 30, 860, 860)), 0.2, 0.08), "myplayertwo-immersion-mobile.webp");
})();
