// Démonstration de l'introduction + visuels sectoriels du configurateur : synchronisation,
// empilement, chargement des photographies, médias personnels.
// Usage : node tests/e2e/simulator-demo.e2e.mjs http://localhost:3210
// Cible OBLIGATOIREMENT le serveur isolé (port 3210). PLAYWRIGHT_MODULE peut pointer vers une
// installation temporaire de Playwright. Aucun e-mail ne peut partir (variables d'envoi vides).
const base = process.argv[2] ?? "http://localhost:3210";
if (new URL(base).port !== "3210") {
  console.error("Refus : cibler le serveur isolé (port 3210).");
  process.exit(2);
}
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({ channel: "msedge" });
let fails = 0;
const ok = (c, m, d = "") => {
  console.log(`${c ? "OK  " : "FAIL"} ${m}${d ? " — " + d : ""}`);
  if (!c) fails++;
};
const DOMAINS = { horizon: "atelier-horizon.example", sienne: "maison-sienne.example", eclipse: "studio-eclipse.example" };
const NAMES = ["horizon", "sienne", "eclipse"];

const open = async (viewport, opts = {}) => {
  const ctx = await browser.newContext({ viewport, ...opts });
  const p = await ctx.newPage();
  const reqs = [];
  p.on("request", (r) => reqs.push({ url: r.url(), t: Date.now() }));
  await p.goto(base + "/simulateur");
  await p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  return { ctx, p, reqs, t0: Date.now() };
};

/* État observable de la démonstration à un instant donné. */
const snap = (p) =>
  p.evaluate(() => {
    const st = document.querySelector("[data-target]");
    const tops = (sel) => {
      const l = [...st.querySelectorAll(`[data-demo=${sel}] [data-universe]`)];
      return { n: l.length, top: l.at(-1)?.dataset.universe ?? null };
    };
    const z = (sel) => parseInt(getComputedStyle(st.querySelector(`[data-demo=${sel}]`)).zIndex || "0", 10);
    const r = (sel) => st.querySelector(`[data-demo=${sel}]`).getBoundingClientRect();
    const s = st.getBoundingClientRect();
    const inside = (b) => b.left >= s.left - 40 && b.right <= s.right + 40 && b.top >= s.top - 2 && b.bottom <= s.bottom + 2;
    return {
      shown: st.dataset.shown,
      target: st.dataset.target,
      url: st.querySelector("[data-demo=url]").textContent,
      desk: tops("browser"),
      phone: tops("phone"),
      z: [z("plate"), z("browser"), z("phone"), z("panel")],
      inside: inside(r("panel")) && inside(r("phone")) && inside(r("browser")),
      panelName: st.querySelectorAll("[data-demo=panel] dd")[1]?.textContent ?? "",
    };
  });

const invariants = (s) => {
  const issues = [];
  if (s.url !== DOMAINS[s.shown]) issues.push(`barre ${s.url} ≠ affiché ${s.shown}`);
  if (s.desk.top !== s.shown || s.phone.top !== s.shown) issues.push(`calques ${s.desk.top}/${s.phone.top} ≠ ${s.shown}`);
  if (s.desk.n !== s.phone.n) issues.push(`piles différentes ${s.desk.n}/${s.phone.n}`);
  if (s.desk.n > 3) issues.push(`pile trop haute ${s.desk.n}`);
  if (!(s.z[0] < s.z[1] && s.z[1] < s.z[2] && s.z[2] < s.z[3])) issues.push(`empilement ${s.z}`);
  if (!s.inside) issues.push("élément hors de la scène");
  return issues;
};

/* ---------- 1. Lecture automatique : invariants échantillonnés pendant ~16 s ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.waitForTimeout(1500);
  let samples = 0, bad = [], transitions = 0;
  const end = Date.now() + 16000;
  while (Date.now() < end) {
    const s = await snap(p);
    samples++;
    if (s.desk.n === 2) transitions++;
    const i = invariants(s);
    if (i.length) bad.push(i.join("; "));
    await p.waitForTimeout(70);
  }
  ok(bad.length === 0, `lecture auto : ${samples} échantillons cohérents (barre, ordinateur, mobile, empilement)`, bad[0]);
  ok(transitions > 0, `des échantillons ont été pris pendant un fondu (${transitions})`);
  await ctx.close();
}

/* ---------- 1b. Aucun temps mort : la barre se termine = le site change (lecture automatique) ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__log = [];
    const st = document.querySelector("[data-target]");
    const mark = (k) => window.__log.push([k, st.dataset.target, st.dataset.shown, performance.now()]);
    new MutationObserver(mark.bind(null, "stage")).observe(st, { attributes: true, attributeFilter: ["data-shown", "data-target"] });
  });
  await p.waitForTimeout(17000);
  const log = await p.evaluate(() => window.__log);
  // pour chaque changement de cible, délai avant que l'univers affiché la rejoigne
  const gaps = [];
  let pendingTarget = null, since = 0;
  for (const [, target, shown, t] of log) {
    if (target !== shown) { if (pendingTarget !== target) { pendingTarget = target; since = t; } }
    else if (pendingTarget === shown) { gaps.push(Math.round(t - since)); pendingTarget = null; }
  }
  // changement de cible et d'affichage simultanés (même instant) = écart nul, donc absent de `gaps`
  const sameInstant = log.filter(([, tg, sh]) => tg === sh).length;
  ok(gaps.every((g) => g <= 200) && log.length >= 2, `bascule du site à l'instant où la barre se termine (écarts > 200 ms : ${gaps.filter((g) => g > 200).length}, bascules observées : ${log.length})`, JSON.stringify(gaps) + " / simultanées " + sameInstant);
  await ctx.close();
}

/* ---------- 2. Clics rapides ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.waitForTimeout(1500);
  let bad = [];
  for (const n of [2, 3, 1, 2, 3, 1, 3]) {
    await p.locator(`button[data-demo-pick='${n}']`).click();
    await p.waitForTimeout(90);
    const i = invariants(await snap(p));
    if (i.length) bad.push(i.join("; "));
  }
  ok(bad.length === 0, "clics rapides : invariants respectés à chaque clic", bad[0]);
  await p.waitForTimeout(4500);
  const s = await snap(p);
  ok(s.shown === "eclipse" && s.target === "eclipse" && s.desk.n === 1 && s.phone.n === 1, "clics rapides : état final = dernier univers, piles réduites à 1", JSON.stringify(s.desk));
  ok(s.panelName.includes("Studio Éclipse"), "clics rapides : panneau sur le dernier univers");
  await ctx.close();
}

/* ---------- 3. Pause pendant une transition, puis reprise ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.waitForTimeout(1500);
  await p.locator("button[data-demo-pick='2']").click();
  // attend le début du fondu (calques empilés), puis met en pause
  await p.waitForFunction(() => document.querySelectorAll("[data-demo=browser] [data-universe]").length === 2, null, { timeout: 6000 });
  await p.getByRole("button", { name: "Mettre en pause" }).click();
  await p.waitForTimeout(1500);
  const s = await snap(p);
  ok(s.desk.n === 1 && invariants(s).length === 0, "pause pendant un fondu : le fondu se termine proprement, état cohérent");
  await p.waitForTimeout(9000);
  const s2 = await snap(p);
  ok(s2.target === s.target && s2.shown === s.shown, "pause : plus aucun changement ensuite");
  await p.getByRole("button", { name: "Reprendre la démonstration" }).click();
  await p.waitForTimeout(8500);
  const s3 = await snap(p);
  ok(s3.target !== s.target && invariants(s3).length === 0, "reprise : la séquence repart et reste cohérente");
  await ctx.close();
}

/* ---------- 4. Photographies : chargement ---------- */
{
  const { ctx, p, reqs } = await open({ width: 1440, height: 900 });
  await p.waitForTimeout(1200);
  const imgs = () => reqs.filter((r) => /\/images\//.test(r.url)).map((r) => r.url.split("/").pop());
  ok(imgs().includes("atelier-horizon.webp"), "la 1re photographie (grande variante) est demandée à l'ouverture", imgs().join(","));
  ok(!imgs().some((n) => /sienne|eclipse/.test(n)), "les autres photographies ne sont pas chargées d'emblée");
  await p.waitForTimeout(3500);
  ok(imgs().some((n) => /maison-sienne/.test(n)), "la photographie suivante est préchargée avant sa bascule");
  ok(!imgs().some((n) => n.endsWith(".png")), "aucune source .png n'est servie");
  const sizes = await p.evaluate(async () => {
    const out = [];
    for (const n of ["atelier-horizon", "maison-sienne", "studio-eclipse"]) {
      const r = await fetch(`/images/simulator/demo/${n}.webp`, { cache: "force-cache" });
      out.push([n, (await r.arrayBuffer()).byteLength, r.status]);
    }
    return out;
  });
  ok(sizes.every(([, b, st]) => st === 200 && b < 260 * 1024), "photographies WebP : statut 200 et moins de 250 Ko", JSON.stringify(sizes.map((x) => [x[0], Math.round(x[1] / 1024) + " Ko"])));
  await ctx.close();
  const m = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await m.p.waitForTimeout(1500);
  const mi = m.reqs.filter((r) => /\/images\//.test(r.url)).map((r) => r.url.split("/").pop());
  ok(mi.includes("atelier-horizon-800.webp") && !mi.includes("atelier-horizon.webp"), "mobile : seule la variante 800 px est chargée", mi.join(","));
  await m.ctx.close();
}

/* ---------- 5. Mouvement réduit : bascule directe, jamais d'empilement ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 }, { reducedMotion: "reduce" });
  await p.waitForTimeout(1200);
  let bad = [];
  for (const n of [2, 3, 1]) {
    await p.locator(`button[data-demo-pick='${n}']`).click();
    await p.waitForTimeout(500);
    const s = await snap(p);
    if (s.shown !== NAMES[n - 1] || s.desk.n !== 1) bad.push(JSON.stringify(s.desk) + s.shown);
    const i = invariants(s);
    if (i.length) bad.push(i.join(";"));
  }
  ok(bad.length === 0, "mouvement réduit : sélection manuelle affichée d'emblée et cohérente", bad[0]);
  await ctx.close();
}

/* ---------- 6. Aucun défaut de superposition à plusieurs tailles ---------- */
for (const [w, h] of [[2560, 1440], [1920, 1080], [1440, 900], [1280, 800], [1024, 768], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 568]]) {
  const { ctx, p } = await open({ width: w, height: h }, { isMobile: w < 700 });
  await p.waitForTimeout(1500);
  const m = await p.evaluate(() => {
    const doc = document.documentElement;
    const h1 = document.querySelector("#sim-title");
    const lines = [...h1.querySelectorAll("span")].map((e) => e.getBoundingClientRect());
    const rows = new Set(lines.map((r) => Math.round(r.top / 4)));
    const col = h1.parentElement.getBoundingClientRect();
    const st = document.querySelector("[data-target]").getBoundingClientRect();
    const panel = document.querySelector("[data-demo=panel]").getBoundingClientRect();
    const ph = document.querySelector("[data-demo=phone]").getBoundingClientRect();
    const br = document.querySelector("[data-demo=browser]").getBoundingClientRect();
    const ratio = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return {
      overflow: doc.scrollWidth - doc.clientWidth,
      titleRows: rows.size,
      titleFits: lines.every((r) => r.right <= col.right + 1),
      panelOnPhone: ratio(panel, ph),
      browserArea: br.width * br.height,
      stageW: st.width,
    };
  });
  ok(m.overflow <= 0, `${w}×${h} : pas de débordement horizontal`);
  ok(m.panelOnPhone === 0, `${w}×${h} : le panneau ne recouvre pas l'aperçu mobile`);
  ok(m.titleFits, `${w}×${h} : le titre reste dans sa colonne`);
  if (w >= 1024) ok(m.titleRows === 3, `${w}×${h} : titre en 3 lignes (« N'imaginez plus / votre futur site. / Visualisez-le. »)`, String(m.titleRows));
  await ctx.close();
}

/* ---------- 7. Configurateur : visuels sectoriels et médias personnels ---------- */
{
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const { ctx, p } = await open({ width: 1440, height: 900 }, { reducedMotion: "reduce" });
  await p.getByRole("button", { name: "Créer ma simulation" }).click();
  await p.getByLabel("Nom de l'entreprise").fill("Chez Test");
  const preview = p.locator("[class*=stage] [data-dir]").first();
  const demoImgs = () => preview.locator("img[data-demo-photo]");
  const personal = () => preview.locator("img[src^='blob:']");
  const industry = async (label) => { await p.getByRole("radio", { name: label }).check({ force: true }); await p.waitForTimeout(300); };
  const goStep = async (n) => {
    const nav = p.getByRole("navigation", { name: "Progression" });
    const cur = async () => (await nav.getByRole("button").evaluateAll((bs) => bs.findIndex((b) => b.getAttribute("aria-current") === "step")));
    while ((await cur()) < n) { await p.getByRole("button", { name: "Suivant" }).click(); await p.waitForTimeout(250); }
    if ((await cur()) > n) { await nav.getByRole("button").nth(n).click(); await p.waitForTimeout(300); }
  };

  for (const [label, id] of [["Artisanat et bâtiment", "atelier-horizon"], ["Restauration", "maison-sienne"], ["Photographie et audiovisuel", "studio-eclipse"]]) {
    await industry(label);
    ok((await demoImgs().count()) >= 1 && (await demoImgs().first().getAttribute("data-demo-photo")) === id, `secteur « ${label} » : visuel ${id}`);
  }
  await industry("Conseil et services");
  ok((await demoImgs().first().getAttribute("data-demo-photo")) === "conseil-services", "conseil : visuel sectoriel dédié (bibliothèque complète)");

  // Indépendance vis-à-vis de la direction artistique (restauration, six directions)
  await industry("Restauration");
  await goStep(1);
  await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  let allKept = true;
  for (let i = 0; i < 6; i++) {
    await p.locator("input[name=direction]").nth(i).check({ force: true });
    await p.waitForTimeout(250);
    const n = await demoImgs().count();
    const id = n ? await demoImgs().first().getAttribute("data-demo-photo") : null;
    if (id !== "maison-sienne") allKept = false;
  }
  ok(allKept, "restauration : la photographie gastronomique reste présente dans les 6 directions");

  // Import personnel : remplace, persiste, retour possible
  await goStep(3);
  ok((await p.locator("[data-demo-visual]").count()) === 1, "étape 4 : le visuel de démonstration est présenté (illustratif)");
  await p.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]").setInputFiles({ name: "perso.png", mimeType: "image/png", buffer: PNG });
  await p.waitForTimeout(600);
  ok((await demoImgs().count()) === 0 && (await personal().count()) >= 1, "import : la photographie personnelle remplace immédiatement le visuel de démonstration");
  await goStep(1);
  await p.locator("input[name=direction]").nth(2).check({ force: true });
  await p.waitForTimeout(300);
  ok((await personal().count()) >= 1 && (await demoImgs().count()) === 0, "changement de direction : la photographie personnelle est conservée");
  await goStep(0);
  await industry("Photographie et audiovisuel");
  ok((await personal().count()) >= 1 && (await demoImgs().count()) === 0, "changement de secteur : la photographie personnelle n'est pas écrasée");
  await goStep(3);
  await p.getByRole("button", { name: "Revenir au visuel de démonstration" }).click();
  await p.waitForTimeout(400);
  ok((await personal().count()) === 0 && (await demoImgs().first().getAttribute("data-demo-photo")) === "studio-eclipse", "retour au visuel de démonstration du secteur courant");
  await ctx.close();
}

await browser.close();
console.log(fails ? `${fails} ÉCHEC(S)` : "TOUT OK");
process.exit(fails ? 1 : 0);
