/* eslint-disable @typescript-eslint/no-require-imports -- script Node autonome */
// Usage (à la racine du projet) : node design/composer-auprodio.cjs
// Compose le visuel « La Perspective » : les captures du vrai site sont projetées
// dans les écrans du décor, puis le mur est prolongé vers le haut avec ses propres
// pixels jusqu'au blanc minéral de la page. Pour actualiser les captures :
// design/realisations/auprodio/capturer.mjs, puis ce script.
const sharp = require("sharp");

const SRC = "design/realisations/auprodio/";
const OUT = "public/images/realisations/";
const K = 1.5; // agrandissement du décor : les captures restent nettes sur écran dense
const E = 170; // hauteur ajoutée au-dessus du décor (en pixels du décor)
const MINERAL = [245, 244, 240];

// Dalle de chaque écran, en pixels du décor : haut-gauche, haut-droit, bas-droit, bas-gauche.
const LAPTOP = { quad: [[205, 253], [833.5, 275], [845, 658], [214, 674]], radius: 5 };
const PHONE = { quad: [[864, 384.25], [1035, 384.25], [1035, 743.5], [864, 743.5]], radius: 22 };
const ISLAND = { x0: 919, y0: 386, x1: 979, y1: 401 };
const STATUS = 44; // bande sous l'encoche, en points du téléphone (390 de large)
// Décor ajouté sur les côtés pour le grand écran : les appareils y prennent moins de place.
const SIDE = { right: 290, floor: 737 };
// Au-delà de 1920 px : décor ajouté de chaque côté de la version grand écran.
const ULTRA = 653;
// Contour du rocher d'angle, en bas à droite : il est déplacé jusqu'au nouveau bord.
const ROCK = [[1352, 942], [1383, 920], [1413, 900], [1440, 887], [1480, 875], [1523, 870], [1550, 860], [1587, 844], [1607, 832], [1633, 821], [1672, 810], [1672, 942]];

const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pingpong = (v, n) => {
  const m = v % (2 * n - 2);
  return m < n ? m : 2 * n - 2 - m;
};
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Prolonge le décor vers le haut : mur, rais de lumière et sommet de la dalle graphite. */
function extend(data, W, H) {
  const out = Buffer.alloc(W * (H + E) * 3);
  data.copy(out, W * E * 3);
  const topEdge = (x) => 125 - (x - 462) * 0.381; // arête supérieure de la dalle
  const rightEdge = (y) => 963.5 - y * 0.167; // arête droite
  const px = (x, y, c) => data[(Math.round(y) * W + Math.round(clamp(x, 0, W - 1))) * 3 + c];

  // Teinte du mur en haut du décor, colonne par colonne, sans la dalle.
  const row = [0, 1, 2].map((c) => {
    const v = Array.from({ length: W }, (_, x) => {
      let sum = 0;
      for (let y = 0; y < 8; y++) sum += px(x, y, c);
      return sum / 8;
    });
    const [a, b] = [752, 985];
    for (let x = a; x <= b; x++) v[x] = v[a] + ((v[b] - v[a]) * (x - a)) / (b - a);
    const sums = [0];
    for (const n of v) sums.push(sums[sums.length - 1] + n);
    return sums;
  });
  const mean = (c, x, r) => {
    const a = Math.round(clamp(x - r, 0, W - 1)), b = Math.round(clamp(x + r, 0, W - 1));
    return (row[c][b + 1] - row[c][a]) / (b - a + 1);
  };
  /** Grain du mur : écart à la moyenne locale, prélevé dans une zone nue à gauche. */
  const grainAt = (x, y, c) => {
    const gx = 40 + ((x * 1 + Math.floor(y / 120) * 97) % 300);
    const gy = 30 + pingpong(y, 120);
    let sum = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) sum += px(gx + i * 2, gy + j * 2, c);
    return px(gx, gy, c) - sum / 49;
  };

  for (let d = 1; d <= E; d++) {
    const y = -d;
    const fade = smooth((d - 6) / (E - 16));
    for (let x = 0; x < W; x++) {
      // Part de la dalle dans ce pixel (bords adoucis sur un pixel).
      const slab = clamp(y - topEdge(x) + 0.5, 0, 1) * clamp(rightEdge(y) - x + 0.5, 0, 1);
      // À droite, les rais de lumière descendent vers la gauche : on les suit en montant.
      const lean = smooth((x - 940) / 120) * 0.9 * d;
      const radius = 1 + d * 0.3;
      for (let c = 0; c < 3; c++) {
        const wall = mean(c, x - lean, radius) + grainAt(x, d, c) * smooth(d / 6);
        const stone = px(x > 940 ? 940 - (x - 940) : x, pingpong(d, 40), c);
        const back = wall * (1 - fade) + MINERAL[c] * fade + (rand() - 0.5) * 2 * (1 - fade);
        out[((E - d) * W + x) * 3 + c] = Math.round(clamp(back * (1 - slab) + stone * slab));
      }
    }
  }
  return out;
}

/** Distance signée au contour du rocher d'angle (positive à l'intérieur), en pixels composés. */
function rockDistance() {
  const poly = ROCK.map(([x, y]) => [x * K, (y + E) * K]);
  return (x, y) => {
    let inside = false, best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    return inside ? best : -best;
  };
}

/**
 * Élargit le visuel composé vers la droite, avec ses propres pixels : le mur et
 * ses rais sont repris un peu plus loin et fondus, le sol (débarrassé du rocher
 * d'angle) se reflète, puis le rocher est reposé tel quel contre le nouveau bord.
 * Rien n'est ajouté à gauche : aucun rocher n'est dupliqué.
 */
function widen(canvas, CW, CH, extra = SIDE.right) {
  const R = Math.round(extra * K);
  const F = Math.round(130 * K), P = Math.round(420 * K); // fondu et décalage du mur
  const W = CW + R;
  const floor = (SIDE.floor + E) * K;
  const rock = rockDistance();

  // Sol sans le rocher : teinte de chaque ligne prise juste à côté, grain du sol nu.
  const base = Buffer.from(canvas);
  const left = Math.round(1336 * K), right = Math.round(1356 * K);
  const tone = [];
  for (let y = Math.floor(floor); y < CH; y++) {
    tone[y] = [0, 1, 2].map((c) => {
      let sum = 0, n = 0;
      for (let j = -3; j <= 3; j++) {
        const yy = Math.min(CH - 1, Math.max(0, y + j));
        for (let x = left; x < right; x++, n++) sum += canvas[(yy * CW + x) * 3 + c];
      }
      return sum / n;
    });
  }
  const patch = { x: Math.round(1450 * K), y: Math.round((745 + E) * K), w: Math.round(180 * K), h: Math.round(50 * K) };
  const grain = (x, y, c) => {
    const gx = patch.x + (x % patch.w), gy = patch.y + pingpong(y, patch.h);
    let sum = 0;
    for (let j = -4; j <= 4; j++) sum += canvas[((gy + j) * CW + gx) * 3 + c];
    return canvas[(gy * CW + gx) * 3 + c] - sum / 9;
  };
  for (let y = Math.floor(floor); y < CH; y++) {
    for (let x = Math.floor(1340 * K); x < CW; x++) {
      const a = smooth((rock(x, y) + 90) / 100); // fondu large : aucune trace du contour
      if (a <= 0) continue;
      for (let c = 0; c < 3; c++) {
        const o = (y * CW + x) * 3 + c;
        base[o] = Math.round(clamp(canvas[o] * (1 - a) + (tone[y][c] + grain(x, y, c)) * a));
      }
    }
  }

  const out = Buffer.alloc(W * CH * 3);
  const matter = extra > SIDE.right ? textures(canvas, CW) : null;
  const walls = new Float32Array(W * 3); // mur reconstitué de la ligne en cours
  const clear = Math.round(1340 * K); // début du sol nu
  const sums = new Float64Array((CW + 1) * 3);
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) for (let c = 0; c < 3; c++) sums[(x + 1) * 3 + c] = sums[x * 3 + c] + base[(y * CW + x) * 3 + c];
    const ground = smooth((y - floor + 24) / 48);
    const at = (x, c) => base[(y * CW + x) * 3 + c];
    for (let x = 0; x < W; x++) {
      // Sol : reflet limité à la partie nue, sans jamais reprendre le socle.
      const mirrored = x < CW ? x : CW - 1 - pingpong(x - CW + 1, CW - clear);
      const blend = smooth((x - (CW - F)) / F);
      const a = smooth((rock(x - R, y) + 1) / 2);
      for (let c = 0; c < 3; c++) {
        let v = at(mirrored, c);
        // Sol : au bord, les reflets s'étirent à l'horizontale, sans symétrie visible.
        const radius = Math.round(clamp((x - CW + 70) * 0.8, 0, 220));
        if (radius > 0 && ground > 0) {
          const a0 = Math.max(x < CW || extra === SIDE.right ? 0 : clear, mirrored - radius), a1 = Math.min(CW - 1, mirrored + radius);
          const smeared = (sums[(a1 + 1) * 3 + c] - sums[a0 * 3 + c]) / (a1 - a0 + 1) + grain(x, y, c);
          v = v * (1 - ground) + smeared * ground;
        }
        // Très grand écran : au-delà de la photographie, le sol étire ses reflets sans
        // jamais les répéter, puis reçoit les veines du sol d'origine.
        if (matter && ground > 0 && x > CW - 320) {
          const join = smooth((x - (CW - 320)) / 420);
          const sx = Math.round(clamp(x < CW ? x : CW - 1 - (x - CW) * 0.22, clear, CW - 1));
          const r = Math.round(40 + 110 * join);
          const a0 = Math.max(clear, sx - r), a1 = Math.min(CW - 1, sx + r);
          const soft = (sums[(a1 + 1) * 3 + c] - sums[a0 * 3 + c]) / (a1 - a0 + 1) + matter.floor(x, y, c);
          v = v * (1 - join * ground) + soft * join * ground;
        }
        if (blend > 0) {
          // Le mur se reprend plus loin, puis se poursuit à partir de ce qu'il vient de produire.
          const from = x - P < CW - F ? at(x - P, c) : walls[(x - P) * 3 + c];
          const wall = (x < CW ? at(x, c) * (1 - blend) : 0) + from * (x < CW ? blend : 1);
          walls[x * 3 + c] = wall;
          v = wall * (1 - ground) + v * ground;
        } else walls[x * 3 + c] = at(x, c);
        if (a > 0 && x - R < CW) v = v * (1 - a) + canvas[(y * CW + (x - R)) * 3 + c] * a;
        out[(y * W + x) * 3 + c] = Math.round(clamp(v));
      }
    }
  }
  return sharp(out, { raw: { width: W, height: CH, channels: 3 } });
}

/**
 * Prolonge vers la gauche : le mur et le sol, les rochers du bord qui retombent
 * en une seule pente, puis le rocher d'angle, retourné, contre le nouveau bord.
 */
function widenLeft(buffer, W0, CH, scene, CW) {
  const L = Math.round(ULTRA * K);
  const W = L + W0;
  const out = Buffer.alloc(W * CH * 3);
  const at = (x, y, c) => buffer[(y * W0 + x) * 3 + c];
  const top = (E + 390) * K, bottom = (E + 760) * K, floor = (E + SIDE.floor) * K;
  const span = Math.round(185 * K);
  // Crête des rochers du bord : première ligne sombre de chaque colonne, puis lissée
  // (les facettes éclairées créaient des dentelures).
  const raw = Array.from({ length: span + 1 }, (_, x) => {
    for (let y = Math.floor(top); y < bottom; y++) if (at(x, y, 0) < 125 && at(x, y + 3, 0) < 125) return y;
    return bottom;
  });
  const window = (x, r) => raw.slice(Math.max(0, x - r), x + r + 1);
  const median = raw.map((_, x) => window(x, 9).sort((i, j) => i - j)[Math.floor(window(x, 9).length / 2)]);
  const crest = median.map((_, x) => {
    const near = median.slice(Math.max(0, x - 6), x + 7);
    return near.reduce((sum, v) => sum + v, 0) / near.length;
  });
  const wallLimit = Math.round(raw[0] - 14 * K);
  const matter = textures(scene, CW);
  // Teinte du sol nu, ligne par ligne, relevée sur la partie droite de la scène.
  const from = Math.round(1420 * K), to = Math.round(1640 * K);
  const floorTone = [];
  for (let y = Math.floor(floor) - 30; y < CH; y++) {
    const clean = Math.min(y, Math.round((E + 800) * K));
    floorTone[y] = [0, 1, 2].map((c) => {
      let sum = 0;
      for (let x = from; x < to; x++) sum += scene[(clean * CW + x) * 3 + c];
      // En bas, le sol s'assombrit comme au premier plan de la photographie.
      return (sum / (to - from)) * (1 - 0.45 * smooth((y - (E + 800) * K) / (140 * K)));
    });
  }
  // Teinte du mur : dégradé vertical très lissé, sans grain (il vient de la matière).
  const wallTone = [0, 1, 2].map((c) => {
    const rows = Array.from({ length: wallLimit + 1 }, (_, y) => {
      let sum = 0;
      for (let i = 0; i < 60; i++) sum += at(i, y, c);
      return sum / 60;
    });
    return rows.map((_, y) => {
      // Dans le fondu du haut, la teinte suit le décor ligne à ligne ; plus bas, elle est lissée.
      const R = Math.round(clamp((y - E * K) * 0.6, 1, 55 * K));
      let sum = 0, n = 0;
      for (let j = Math.max(0, y - R); j <= Math.min(wallLimit, y + R); j++, n++) sum += rows[j];
      return sum / n;
    });
  });
  const rock = rockDistance();
  for (let y = 0; y < CH; y++) for (let x = 0; x < W0; x++) for (let c = 0; c < 3; c++) out[(y * W + x + L) * 3 + c] = at(x, y, c);
  /** Lecture entre deux pixels : la pente étirée reste nette, sans marches. */
  const sample = (x, y, c) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const x1 = Math.min(span, x0 + 1), y1 = Math.min(CH - 1, y0 + 1);
    return (at(x0, y0, c) * (1 - fx) + at(x1, y0, c) * fx) * (1 - fy) + (at(x0, y1, c) * (1 - fx) + at(x1, y1, c) * fx) * fy;
  };
  for (let d = 1; d <= L; d++) {
    const x = L - d;
    const turn = (d * 0.55) % (2 * span);
    const sx = turn < span ? turn : 2 * span - turn;
    const low = Math.floor(sx), high = Math.min(span, low + 1);
    const edge = crest[low] * (1 - (sx - low)) + crest[high] * (sx - low);
    const drop = Math.pow(d / (400 * K), 1.35) * (CH - raw[0]);
    const line = edge + drop;
    const join = smooth(d / (90 * K));
    for (let y = 0; y < CH; y++) {
      const stone = smooth((y - line + 1.5) / 3);
      const sy = clamp(y - drop, edge + 2, CH - 1);
      const ground = smooth((y - floor + 3) / 6);
      // Rocher d'angle retourné, contre le bord gauche.
      const mx = CW - 1 - x;
      const corner = mx >= 0 && x < CW ? smooth((rock(mx, y) + 1) / 2) : 0;
      // La lueur verte n'est pas reprise sur la pente : la pierre reste grise.
      const green = stone > 0 ? smooth((sample(sx, sy, 1) - sample(sx, sy, 2) - 12) / 30) : 0;
      const grey = stone > 0 ? 0.6 * sample(sx, sy, 2) + 0.32 * sample(sx, sy, 0) : 0;
      for (let c = 0; c < 3; c++) {
        let wall = wallTone[c][Math.min(y, wallLimit)] + matter.wall(d, y, c) * smooth(y / (E * K));
        // Au raccord, le mur d'origine se reflète puis cède la place.
        const keep = (1 - join) * smooth((wallLimit - y) / (50 * K));
        if (keep > 0) wall = at(pingpong(d, Math.round(36 * K)), y, c) * keep + wall * (1 - keep);
        // Juste au-dessus de la crête, les premières colonnes prolongent le mur d'origine.
        const seam = y < Math.min(...raw.slice(0, Math.round(12 * K) + 1)) - 4 ? 1 - smooth(d / (30 * K)) : 0;
        if (seam > 0) wall = at(pingpong(d, Math.round(12 * K)), y, c) * seam + wall * (1 - seam);
        let v = ground > 0 ? wall * (1 - ground) + (floorTone[y][c] + matter.floor(d, y, c)) * ground : wall;
        if (stone > 0) v = v * (1 - stone) + (sample(sx, sy, c) * (1 - green) + grey * green) * stone;
        if (corner > 0) v = v * (1 - corner) + scene[(y * CW + mx) * 3 + c] * corner;
        out[(y * W + x) * 3 + c] = Math.round(clamp(v));
      }
    }
  }
  return sharp(out, { raw: { width: W, height: CH, channels: 3 } });
}

/** Moyenne d'un carré de l'image composée, en temps constant (table des sommes). */
function boxMean(scene, CW, x0, y0, w, h) {
  const sat = new Float64Array((w + 1) * (h + 1) * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        const i = ((y + 1) * (w + 1) + x + 1) * 3 + c;
        sat[i] = scene[((y0 + y) * CW + x0 + x) * 3 + c] + sat[i - 3] + sat[i - (w + 1) * 3] - sat[i - (w + 2) * 3];
      }
    }
  }
  return (x, y, rx, ry, c) => {
    const ax = Math.max(0, x - x0 - rx), bx = Math.min(w, x - x0 + rx + 1);
    const ay = Math.max(0, y - y0 - ry), by = Math.min(h, y - y0 + ry + 1);
    const at = (i, j) => sat[(j * (w + 1) + i) * 3 + c];
    return (at(bx, by) - at(ax, by) - at(bx, ay) + at(ax, ay)) / ((bx - ax) * (by - ay));
  };
}

/**
 * Matières prélevées sur les parties nues de la scène, débarrassées de leurs
 * dégradés : moucheture du mur, veines horizontales du sol. Parcourues en
 * aller-retour, sur deux périodes différentes, elles ne forment ni bloc ni joint.
 */
function textures(scene, CW) {
  // Mur nu, à gauche de la dalle et au-dessus des rochers : aucun rai, aucun objet.
  const wall = { x: 0, y: Math.round((E + 6) * K), w: Math.round(400 * K), h: Math.round(214 * K) }; // le portable commence à 232
  const wallMean = boxMean(scene, CW, wall.x, wall.y, wall.w, wall.h);
  const R = Math.round(16 * K);
  // Sol nu : au-dessus du rocher d'angle. Plus bas, ces mêmes lignes sont reprises en aller-retour.
  const low = Math.round((E + 805) * K), depth = Math.round(55 * K);
  const floorMean = boxMean(scene, CW, Math.round(1340 * K), Math.round((E + 700) * K), Math.round(330 * K), low - Math.round((E + 700) * K));
  const mottle = (d, y, w, h, c) => {
    const x = wall.x + R + pingpong(d, w);
    const yy = wall.y + R + pingpong(y, h);
    return scene[(yy * CW + x) * 3 + c] - wallMean(x, yy, R, R, c);
  };
  return {
    wall: (d, y, c) => 0.75 * mottle(d, y, wall.w - 2 * R, wall.h - 2 * R, c) + 0.55 * mottle(d + 211, y + 137, Math.round(241 * K), Math.round(131 * K), c),
    floor(d, y, c) {
      const row = y < low ? y : low - 1 - pingpong(y - low, depth);
      const veins = (width, shift) => {
        const x = Math.round(1360 * K) + pingpong(d + shift, width);
        return scene[(row * CW + x) * 3 + c] - floorMean(x, row, Math.round(30 * K), 2, c);
      };
      return 0.6 * veins(Math.round(280 * K), 0) + 0.4 * veins(Math.round(173 * K), 317);
    },
  };
}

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

/** Distance (positive à l'intérieur) au bord d'un rectangle aux coins arrondis. */
function inside(x, y, w, h, r) {
  const qx = Math.abs(x - w / 2) - (w / 2 - r);
  const qy = Math.abs(y - h / 2) - (h / 2 - r);
  return r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
}

/** Projette une capture dans un écran, en gardant les reflets (quasi nuls) de la dalle. */
function project(canvas, CW, screen, shot, keep) {
  const quad = screen.quad.map(([x, y]) => [x * K, (y + E) * K]);
  const map = toUnit(quad);
  const width = (Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]) + Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1])) / 2;
  const height = (Math.hypot(quad[3][0] - quad[0][0], quad[3][1] - quad[0][1]) + Math.hypot(quad[2][0] - quad[1][0], quad[2][1] - quad[1][1])) / 2;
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
          if (inside(u * width, v * height, width, height, radius) <= 0 || keep?.(x / K, y / K - E)) continue;
          cover++;
          for (let c = 0; c < 3; c++) sum[c] += sample(u, v, c);
        }
      }
      if (!cover) continue;
      const a = cover / (S * S);
      const o = (py * CW + px) * 3;
      for (let c = 0; c < 3; c++) {
        const glass = canvas[o + c] * 0.6;
        const lit = 255 - ((255 - sum[c] / cover) * (255 - glass)) / 255;
        canvas[o + c] = Math.round(canvas[o + c] * (1 - a) + lit * a);
      }
    }
  }
}

(async () => {
  const { data, info } = await sharp(SRC + "decor.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const extended = extend(data, info.width, info.height);
  const CW = Math.round(info.width * K);
  const CH = Math.round((info.height + E) * K);
  const canvas = await sharp(extended, { raw: { width: info.width, height: info.height + E, channels: 3 } })
    .resize(CW, CH, { kernel: "lanczos3" })
    .raw()
    .toBuffer();

  // Captures ramenées à environ deux fois leur taille finale avant projection.
  const laptopShot = await sharp(SRC + "ecran-ordinateur.png").removeAlpha().resize({ width: 1900 }).raw().toBuffer({ resolveWithObject: true });
  const phone = await sharp(SRC + "ecran-telephone.png").removeAlpha().resize({ width: 780 }).png().toBuffer();
  const top = Math.round((STATUS * 780) / 390);
  const phoneShot = await sharp(phone).extend({ top, extendWith: "copy" }).raw().toBuffer({ resolveWithObject: true });

  const island = (x, y) => inside(x - ISLAND.x0, y - ISLAND.y0, ISLAND.x1 - ISLAND.x0, ISLAND.y1 - ISLAND.y0, (ISLAND.y1 - ISLAND.y0) / 2) > 0;
  project(canvas, CW, LAPTOP, laptopShot);
  project(canvas, CW, PHONE, phoneShot, island);

  const full = () => sharp(canvas, { raw: { width: CW, height: CH, channels: 3 } });
  const save = async (image, name) => {
    const out = await image.webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(OUT + name);
    console.log(name, out.width, out.height, Math.round(out.size / 1024), "Ko");
  };
  await save(full(), "auprodio-perspective.webp");
  await save(widen(canvas, CW, CH), "auprodio-perspective-large.webp");
  const right = await widen(canvas, CW, CH, SIDE.right + ULTRA).raw().toBuffer({ resolveWithObject: true });
  const ultra = await widenLeft(right.data, right.info.width, CH, canvas, CW).png().toBuffer();
  await save(sharp(ultra).resize({ width: 3840 }), "auprodio-perspective-ultra.webp");
  // Cadrage téléphone : les deux appareils et leur socle, rochers des bords écartés.
  const region = { left: Math.round(150 * K), top: Math.round((E - 130) * K), width: Math.round(970 * K), height: Math.round(1010 * K) };
  await save(full().extract(region), "auprodio-perspective-mobile.webp");
})();
