/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/composer-focus.cjs
// Hero « Le Focus » d'Auprodio : les écrans redessinés des deux décors sont
// remplacés par les captures du vrai site (design/realisations/auprodio/
// capturer.mjs), puis les décors sont exportés en WebP.
const sharp = require("sharp");

const SRC = "design/realisations/auprodio/";
const OUT = "public/images/realisations/";
const STATUS = 44; // bande sous l'encoche, en points du téléphone (390 de large)

// En pixels du décor. Dalles : haut-gauche, haut-droit, bas-droit, bas-gauche.
// `front` : contour du téléphone, qui passe devant le portable. `notch` : encoche.
const SCENES = [
  {
    name: "desktop",
    scale: 1.5, // le décor est agrandi pour que les captures restent nettes
    quality: 86,
    laptop: [[988.5, 285.5], [1471, 238.8], [1408, 619], [925.5, 606]],
    phone: [[1413, 368], [1556, 359], [1494, 691], [1341.5, 683]],
    front: [[1334, 682], [1356, 575], [1380.5, 470], [1398, 391], [1406, 372], [1416, 363], [1431, 359], [1539, 353.5], [1557, 362], [1563, 380], [1501, 700], [1340, 700]],
    notch: [[1440, 362], [1529, 356], [1523, 376], [1514, 381], [1449, 385], [1442, 379]],
  },
  {
    name: "mobile",
    scale: 1.25,
    quality: 82,
    laptop: [[237, 767.5], [755.5, 719.5], [700, 1137], [160, 1134]],
    phone: [[671, 849.5], [834, 841.5], [777.5, 1251], [593, 1243]],
    front: [[586, 1232], [613, 1066], [634, 966], [653, 866], [668, 849], [690, 841], [824, 833.5], [846, 849], [852, 868], [800, 1262], [596, 1258]],
    notch: [[705, 849], [799, 842], [795, 861], [786, 866], [714, 871], [707, 864]],
  },
];

const within = (poly, x, y) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};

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

/** Projette une capture dans une dalle aux coins arrondis, bords suréchantillonnés. */
function project(canvas, CW, K, corners, shot, radius, hidden) {
  const quad = corners.map(([x, y]) => [x * K, y * K]);
  const map = toUnit(quad);
  const span = (a, b) => Math.hypot(quad[a][0] - quad[b][0], quad[a][1] - quad[b][1]);
  const width = (span(0, 1) + span(3, 2)) / 2, height = (span(0, 3) + span(1, 2)) / 2;
  const r = radius * K;
  const { data, info } = shot;
  const sample = (u, v, c) => {
    const x = Math.max(0, Math.min(info.width - 1, u * info.width - 0.5));
    const y = Math.max(0, Math.min(info.height - 1, v * info.height - 0.5));
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, info.width - 1), y1 = Math.min(y0 + 1, info.height - 1);
    const at = (i, j) => data[(j * info.width + i) * 3 + c];
    return (at(x0, y0) * (1 - x + x0) + at(x1, y0) * (x - x0)) * (1 - y + y0) + (at(x0, y1) * (1 - x + x0) + at(x1, y1) * (x - x0)) * (y - y0);
  };
  const xs = quad.map((p) => p[0]), ys = quad.map((p) => p[1]);
  const S = 3;
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
    for (let px = Math.floor(Math.min(...xs)); px <= Math.ceil(Math.max(...xs)); px++) {
      let cover = 0;
      const sum = [0, 0, 0];
      for (let i = 0; i < S; i++) {
        for (let j = 0; j < S; j++) {
          const x = px + (i + 0.5) / S, y = py + (j + 0.5) / S;
          const [u, v] = map(x, y);
          const qx = Math.abs(u * width - width / 2) - (width / 2 - r), qy = Math.abs(v * height - height / 2) - (height / 2 - r);
          if (r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)) <= 0 || hidden?.(x / K, y / K)) continue;
          cover++;
          for (let c = 0; c < 3; c++) sum[c] += sample(u, v, c);
        }
      }
      const a = cover / (S * S);
      const o = (py * CW + px) * 3;
      for (let c = 0; cover && c < 3; c++) canvas[o + c] = Math.round(canvas[o + c] * (1 - a) + (sum[c] / cover) * a);
    }
  }
}

(async () => {
  const laptop = await sharp(SRC + "ecran-ordinateur.png").removeAlpha().resize({ width: 1440 }).raw().toBuffer({ resolveWithObject: true });
  const narrow = await sharp(SRC + "ecran-telephone.png").removeAlpha().resize({ width: 780 }).png().toBuffer();
  const phone = await sharp(narrow).extend({ top: (STATUS * 780) / 390, extendWith: "copy" }).raw().toBuffer({ resolveWithObject: true });

  for (const scene of SCENES) {
    const source = sharp(`${SRC}focus-${scene.name}.png`).removeAlpha();
    const { width, height } = await source.metadata();
    const CW = Math.round(width * scene.scale), CH = Math.round(height * scene.scale);
    const canvas = await source.resize(CW, CH, { kernel: "lanczos3" }).raw().toBuffer();
    project(canvas, CW, scene.scale, scene.laptop, laptop, 4, (x, y) => within(scene.front, x, y));
    project(canvas, CW, scene.scale, scene.phone, phone, 20, (x, y) => within(scene.notch, x, y));
    const out = await sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } })
      .webp({ quality: scene.quality, effort: 6, smartSubsample: true })
      .toFile(`${OUT}auprodio-focus-${scene.name}.webp`);
    console.log(scene.name, out.width, out.height, Math.round(out.size / 1024), "Ko");
  }
})();
