/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/composer-myzis.cjs
// Compose le visuel « La Matière » : les captures du vrai site sont projetées dans
// les écrans du décor. Une bande de mur vide est retirée pour que les appareils aient
// la taille de ceux des deux autres projets, puis le décor est complété avec ses
// propres pixels. Pour actualiser les captures : design/realisations/myzis/capturer.mjs.
const sharp = require("sharp");

const SRC = "design/realisations/myzis/";
const OUT = "public/images/realisations/";
const K = 1.5; // agrandissement du décor : les captures restent nettes sur écran dense
const TOP = 40; // hauteur ajoutée en haut : peu, les feuilles ne se prêtent pas au reflet
const BOTTOM = 160; // reflet sur le sol poli
const LEFT = 50; // rogné à gauche
const CUT = { from: 1330, width: 153, fade: 150 }; // bande de mur vide retirée
const SIDE = 571; // décor ajouté de chaque côté au-delà de 1920 px

// Dalle de chaque écran, en pixels du décor : haut-gauche, haut-droit, bas-droit, bas-gauche.
const LAPTOP = { quad: [[291, 260], [841, 277.5], [856, 599.5], [307, 612]], radius: 4 };
const PHONE = { quad: [[871, 364.5], [1007, 364.5], [1007, 658], [871, 658]], radius: 20 };
const NOTCH = { x0: 901, y0: 340, x1: 976, y1: 376.5, r: 11 };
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

/** Retire la bande de mur vide en fondant ses deux bords, et rogne la gauche. */
function tighten(scene, W, H) {
  const nw = W - LEFT - CUT.width;
  const out = Buffer.alloc(nw * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < nw; x++) {
      const a = x + LEFT; // avant la coupe
      const b = a + CUT.width; // après la coupe
      const t = smooth((a - CUT.from) / CUT.fade);
      for (let c = 0; c < 3; c++) {
        const v = t <= 0 ? scene[(y * W + a) * 3 + c] : t >= 1 ? scene[(y * W + b) * 3 + c] : scene[(y * W + a) * 3 + c] * (1 - t) + scene[(y * W + b) * 3 + c] * t;
        out[(y * nw + x) * 3 + c] = Math.round(v);
      }
    }
  }
  return { data: out, width: nw, height: H };
}

/**
 * Complète le haut (sommet de la dalle de travertin, mur, feuillage en reflet) et
 * le bas (reflet du sol).
 */
function extendVertically(data, W, H) {
  const FH = H + TOP + BOTTOM;
  const out = Buffer.alloc(W * FH * 3);
  data.copy(out, W * TOP * 3);
  const at = (x, y, c) => data[(y * W + Math.round(clamp(x, 0, W - 1))) * 3 + c];
  // Dalle coupée par le haut du cadre : arête gauche qui monte, arête droite quasi verticale.
  const topEdge = (x) => 95 - (x - (495 - LEFT)) * 0.385;
  const rightEdge = (y) => 920 - LEFT - y * 0.07;
  for (let d = 1; d <= TOP; d++) {
    const y = -d;
    for (let x = 0; x < W; x++) {
      const slab = clamp(y - topEdge(x) + 0.5, 0, 1) * clamp(rightEdge(y) - x + 0.5, 0, 1);
      // Autour du sommet de la dalle, le mur nu est repris de part et d'autre.
      const behind = smooth((x - 500) / 60) * smooth((950 - x) / 60); // raccord fondu
      // À droite, le reflet glisse en diagonale : feuilles et ombres ne font pas de chevron.
      const sx = x - d * 1.3 * smooth((x - 950) / 120);
      const t = smooth((x - 620) / 240);
      for (let c = 0; c < 3; c++) {
        let wall = at(sx, d, c);
        if (behind > 0) {
          const filled = at(496 - pingpong(Math.abs(x - 500), 90), d, c) * (1 - t) + at(885 + pingpong(Math.abs(950 - x), 60), d, c) * t;
          // Les premières lignes restent celles du décor : pas de ligne au raccord.
          // Là où le décor contient déjà la dalle, son reflet n'est pas repris.
          const mix = behind * (topEdge(x) > d + 3 ? smooth(d / 30) : 1);
          wall = wall * (1 - mix) + filled * mix;
        }
        // La pointe de la seconde dalle non plus.
        if (d > 34 && Math.abs(x - 994) < 24) wall = at(955, d, c);
        const stone = at(x > 830 ? 830 - (x - 830) : x, pingpong(d, 60), c);
        out[((TOP - d) * W + x) * 3 + c] = Math.round(clamp(wall * (1 - slab) + stone * slab + (rand() - 0.5) * 2));
      }
    }
  }
  const floor = [0, 1, 2].map((c) => {
    let sum = 0, n = 0;
    for (let y = H - 40; y < H - 4; y += 4) for (let x = 1250; x < W; x += 7, n++) sum += at(x, y, c);
    return sum / n;
  });
  for (let d = 1; d <= BOTTOM; d++) {
    const ys = H - 1 - d;
    const r = 1 + Math.floor(d / 14);
    const fade = smooth((d - 20) / BOTTOM) * 0.85;
    for (let x = 0; x < W; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let j = -r; j <= r; j++) sum += at(x + j, ys, c);
        const v = (sum / (2 * r + 1)) * (1 - fade) + floor[c] * fade;
        out[((TOP + H - 1 + d) * W + x) * 3 + c] = Math.round(clamp(v + (rand() - 0.5) * 2));
      }
    }
  }
  return out;
}

/**
 * Très grand écran : le décor se prolonge de chaque côté en profondeur floue
 * (rochers, feuillage et ombres en reflet) jusqu'à la teinte du mur.
 */
async function widen(canvas, CW, CH) {
  const L = Math.round(SIDE * K);
  const W = CW + 2 * L;
  const out = Buffer.alloc(W * CH * 3);
  // Lumière sans formes : les ombres du feuillage s'y fondent, sans motif symétrique.
  const haze = await sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } }).blur(48).raw().toBuffer();
  const shift = Math.round(578 * K); // mur, ombres et sol repris plus à gauche
  const rocks = (TOP + 440) * K;
  // La mise au point se relâche avant les bords : aucune couture avec le prolongement.
  const margin = Math.round(230 * K);
  for (let y = 0; y < CH; y++) {
    const high = smooth((rocks - y) / (90 * K)); // à gauche, les rochers restent nets
    for (let x = 0; x < CW; x++) {
      const b = Math.max(0.8 * smooth((x - (CW - margin)) / margin), 0.8 * high * smooth((margin - x) / margin));
      for (let c = 0; c < 3; c++) {
        const i = (y * CW + x) * 3 + c;
        out[(y * W + x + L) * 3 + c] = Math.round(canvas[i] * (1 - b) + haze[i] * b);
      }
    }
  }
  for (let d = 1; d <= L; d++) {
    // À droite : le bord se reflète sur quelques pixels puis cède la place au décor déplacé.
    const join = smooth(d / (110 * K));
    const near = pingpong(d, Math.round(120 * K));
    const xr = L + CW - 1 + d;
    const from = Math.min(CW - 1, CW - 1 + d - shift);
    // À gauche : les rochers du bord retombent en pente dans le même décor clair.
    const xl = L - d;
    const rockX = pingpong(d, Math.round(190 * K));
    const calm = Math.round((1360 - LEFT) * K) + pingpong(d, Math.round(250 * K));
    for (let y = 0; y < CH; y++) {
      const fall = Math.min(Math.max(0, y - rocks * 0.6), d * 0.55);
      const gone = smooth((d - 260 * K) / (240 * K));
      const rock = smooth((y - rocks - d * 0.55 + 20) / 40) * (1 - gone);
      for (let c = 0; c < 3; c++) {
        const edge = (y * CW + CW - 1 - near) * 3 + c;
        const blurred = 0.8 + 0.2 * smooth(d / (60 * K));
        const right = (canvas[edge] * (1 - blurred) + haze[edge] * blurred) * (1 - join) + haze[(y * CW + from) * 3 + c] * join;
        out[(y * W + xr) * 3 + c] = Math.round(clamp(right + (rand() - 0.5) * 2));
        const back = haze[(y * CW + calm) * 3 + c];
        const stone = canvas[(Math.round(Math.max(0, y - fall)) * CW + rockX) * 3 + c];
        const blend = smooth(d / (60 * K));
        const high = smooth((rocks - y) / (90 * K));
        const mirror = (y * CW + rockX) * 3 + c;
        const behind = (canvas[mirror] * (1 - 0.8 * high) + haze[mirror] * 0.8 * high) * (1 - blend) + back * blend;
        out[(y * W + xl) * 3 + c] = Math.round(clamp(behind * (1 - rock) + stone * rock + (rand() - 0.5) * 2));
      }
    }
  }
  return sharp(out, { raw: { width: W, height: CH, channels: 3 } });
}

/** Fond le haut et le bas d'un cadrage (parts de sa hauteur) dans la couleur de la section. */
async function intoColor(image, color, top, bottom) {
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) {
    const t = y / info.height;
    const keep = Math.min(top ? smooth(t / top) : 1, bottom ? smooth((1 - t) / bottom) : 1);
    if (keep >= 1) continue;
    for (let x = 0; x < info.width; x++) {
      for (let c = 0; c < 3; c++) {
        const o = (y * info.width + x) * 3 + c;
        data[o] = Math.round(clamp(data[o] * keep + color[c] * (1 - keep) + (rand() - 0.5) * 2));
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

  // Ce qui n'est pas la dalle sombre (une feuille devant l'écran) reste devant.
  const glass = (x, y) => (data[(Math.round(y) * W + Math.round(x)) * 3] + data[(Math.round(y) * W + Math.round(x)) * 3 + 1]) / 2 < 80;
  const laptopShot = await sharp(SRC + "ecran-ordinateur.png").removeAlpha().resize({ width: 1650 }).raw().toBuffer({ resolveWithObject: true });
  const phone = await sharp(SRC + "ecran-telephone.png").removeAlpha().resize({ width: 500 }).png().toBuffer();
  const top = Math.round((STATUS * 500) / 390);
  const phoneShot = await sharp(phone).extend({ top, extendWith: "copy" }).raw().toBuffer({ resolveWithObject: true });
  project(scene, DW, LAPTOP, laptopShot, (x, y) => y > 590 && x < 370 && !glass(x, y));
  project(scene, DW, PHONE, phoneShot, within(NOTCH));

  // Coupe et extension aux dimensions d'origine, puis retour en haute définition.
  const small = await sharp(scene, { raw: { width: DW, height: DH, channels: 3 } }).resize(W, H).raw().toBuffer();
  const tight = tighten(small, W, H);
  const extended = extendVertically(tight.data, tight.width, H);
  const NW = tight.width, NH = H + TOP + BOTTOM;
  const CW = Math.round(NW * K), CH = Math.round(NH * K);
  const canvas = await sharp(extended, { raw: { width: NW, height: NH, channels: 3 } }).resize(CW, CH, { kernel: "lanczos3" }).raw().toBuffer();
  // La partie photographiée reprend sa pleine définition (coupe faite à cette échelle).
  const sharpPart = await sharp(scene, { raw: { width: DW, height: DH, channels: 3 } })
    .extract({ left: Math.round(LEFT * K), top: 0, width: Math.round((CUT.from - LEFT) * K), height: DH - 3 })
    .raw()
    .toBuffer();
  const pw = Math.round((CUT.from - LEFT) * K);
  for (let y = 0; y < DH - 3; y++) sharpPart.copy(canvas, ((y + Math.round(TOP * K)) * CW) * 3, y * pw * 3, (y + 1) * pw * 3);

  const full = () => sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } });
  const save = async (image, name) => {
    const out = await image.webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(OUT + name);
    console.log(name, out.width, out.height, Math.round(out.size / 1024), "Ko");
  };
  const box = (x, y, w, h) => ({ left: Math.round(x * K), top: Math.round(y * K), width: Math.round(w * K), height: Math.round(h * K) });
  // Teinte du mur, pour le fond de la section sur tablette et téléphone.
  const wall = [0, 1, 2].map((c) => {
    let sum = 0, n = 0;
    for (let x = Math.round(700 * K); x < CW; x += 7, n++) sum += canvas[x * 3 + c];
    return Math.round(sum / n);
  });
  console.log("mur", "#" + wall.map((v) => v.toString(16).padStart(2, "0")).join(""));
  await save(full(), "myzis-matiere.webp");
  const ultra = await (await widen(canvas, CW, CH)).png().toBuffer();
  await save(sharp(ultra).resize({ width: 3840 }), "myzis-matiere-ultra.webp");
  await save(await intoColor(full().extract(box(60, 60, 1280, 900)), wall, 0.12, 0.06), "myzis-matiere-tablette.webp");
  await save(await intoColor(full().extract(box(230 - LEFT, TOP + 30, 830, 791)), wall, 0.14, 0.06), "myzis-matiere-mobile.webp");
})();
