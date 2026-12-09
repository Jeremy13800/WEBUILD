// Bibliothèque photographique sectorielle : 13 associations, 78 combinaisons secteur × direction
// sur 3 formats, chargement réseau, changements rapides, priorité des médias personnels,
// erreurs de chargement, miniatures, absence de PNG publics.
// Usage : node tests/e2e/simulator-photos.e2e.mjs http://localhost:3210
// Cible OBLIGATOIREMENT le serveur isolé (port 3210, variables d'envoi vides : aucun e-mail possible).
const base = process.argv[2] ?? "http://localhost:3210";
if (new URL(base).port !== "3210") {
  console.error("Refus : cibler le serveur isolé (port 3210).");
  process.exit(2);
}
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({ channel: "msedge" });
let fails = 0;
let passes = 0;
const ok = (c, m, d = "") => {
  console.log(`${c ? "OK  " : "FAIL"} ${m}${d && !c ? " — " + d : ""}`);
  if (c) passes++;
  else fails++;
};
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

const SECTORS = [
  ["artisanat", "Artisanat et bâtiment", "atelier-horizon"],
  ["commerce", "Commerce", "commerce"],
  ["restauration", "Restauration", "maison-sienne"],
  ["immobilier", "Immobilier", "immobilier"],
  ["beaute", "Beauté et bien-être", "beaute-bien-etre"],
  ["sport", "Sport et coaching", "sport-coaching"],
  ["photo", "Photographie et audiovisuel", "studio-eclipse"],
  ["tourisme", "Tourisme et hébergement", "tourisme-hebergement"],
  ["conseil", "Conseil et services", "conseil-services"],
  ["sante", "Santé et professions libérales", "sante-professions-liberales"],
  ["auto", "Automobile", "automobile"],
  ["associations", "Associations", "associations"],
  ["autre", "Autre activité", "autre-activite"],
];
const NEW_IDS = SECTORS.map((s) => s[2]).filter((id) => !["atelier-horizon", "maison-sienne", "studio-eclipse"].includes(id));
const DIRS = ["signature", "minimal", "editorial", "impact", "naturel", "corporate"];
const DEVICES = ["desktop", "tablet", "mobile"];

const open = async (viewport = { width: 1440, height: 900 }, opts = {}) => {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", isMobile: viewport.width < 700, hasTouch: viewport.width < 700, ...opts });
  const p = await ctx.newPage();
  const errors = [];
  const requests = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => requests.push(r.url()));
  if (opts.beforeGoto) await opts.beforeGoto(p);
  await p.goto(base + "/simulateur");
  await p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  return { ctx, p, errors, requests };
};
const start = async (p) => {
  await p.getByRole("button", { name: "Créer ma simulation" }).click();
  await p.getByLabel("Nom de l'entreprise").fill("Votre entreprise");
};
const stage = (p) => p.locator("[class*=stage] [data-dir]").first();
const heroImg = (p) => stage(p).locator("section").first().locator("img[data-demo-photo]");
const navBtn = (p, i) => p.getByRole("navigation", { name: "Progression" }).locator("ol").getByRole("button").nth(i);
const sector = async (p, label) => {
  await p.getByRole("radio", { name: label, exact: true }).check({ force: true });
  if (label === "Autre activité") await p.getByLabel("Votre activité").fill("Studio créatif");
};
const loaded = (p) =>
  p.waitForFunction(() => {
    const i = document.querySelector("[class*=stage] [data-dir] section img[data-demo-photo]");
    return !!i && i.complete && i.naturalWidth > 0;
  }, null, { timeout: 8000 }).then(() => true, () => false);
const demoReqs = (reqs) => reqs.filter((u) => u.includes("/images/simulator/demo/")).map((u) => u.split("/").pop());

/* ---------- 1. Fichiers servis, aucun PNG public ---------- */
{
  const { ctx, p } = await open();
  const res = await p.evaluate(async (ids) => {
    const out = [];
    for (const id of ids) {
      for (const f of [`${id}.webp`, `${id}-800.webp`]) {
        const r = await fetch(`/images/simulator/demo/${f}`);
        out.push([f, r.status, r.headers.get("content-type")]);
      }
      const png = await fetch(`/images/${id}.png`);
      out.push([`${id}.png`, png.status, null]);
    }
    return out;
  }, SECTORS.map((s) => s[2]));
  const webp = res.filter(([f]) => f.endsWith(".webp"));
  ok(webp.length === 26 && webp.every(([, s, t]) => s === 200 && t === "image/webp"), "26 fichiers WebP servis (13 × 2 variantes)", JSON.stringify(webp.filter(([, s]) => s !== 200)));
  ok(res.filter(([f]) => f.endsWith(".png")).every(([, s]) => s === 404), "les 13 sources PNG ne sont plus publiques (404)");
  await ctx.close();
}

/* ---------- 2. Chargement : rien de superflu à l'ouverture, une requête par photo ---------- */
{
  const { ctx, p, requests, errors } = await open();
  await p.waitForTimeout(1500);
  const intro = demoReqs(requests);
  ok(!intro.some((n) => NEW_IDS.some((id) => n.startsWith(id + ".") || n.startsWith(id + "-"))), "introduction : aucune des 10 nouvelles photographies n'est téléchargée", intro.join(","));
  await start(p);
  await sector(p, "Commerce");
  ok(await loaded(p), "Commerce : photographie chargée dans l'aperçu");
  await p.getByRole("button", { name: /étape suivante/ }).click();
  await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  await p.waitForTimeout(800);
  const thumbs = await p.locator("[class*=thumb] img[data-demo-photo]").evaluateAll((is) => is.map((i) => [i.dataset.demoPhoto, i.complete && i.naturalWidth > 0]));
  ok(thumbs.length === 6 && thumbs.every(([id, l]) => id === "commerce" && l), "6 miniatures : photographie du secteur, chargées", JSON.stringify(thumbs));
  const n = demoReqs(requests).filter((u) => u === "commerce.webp").length;
  ok(n === 1, "aperçu + 6 miniatures : une seule requête réseau pour la photographie (cache navigateur)", `requêtes : ${n}`);
  const others = demoReqs(requests).filter((u) => NEW_IDS.some((id) => u.startsWith(id)) && !u.startsWith("commerce"));
  ok(others.length === 0, "aucune photographie d'un autre secteur téléchargée", others.join(","));
  ok(!requests.some((u) => /\/images\/.*\.png(\?|$)/.test(u)), "aucune requête vers un PNG archivé");
  // Actualisation des miniatures au changement de secteur
  await navBtn(p, 0).click();
  await sector(p, "Automobile");
  await p.getByRole("button", { name: /étape suivante/ }).click();
  await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  await p.waitForTimeout(600);
  const t2 = await p.locator("[class*=thumb] img[data-demo-photo]").evaluateAll((is) => is.map((i) => i.dataset.demoPhoto));
  ok(t2.length === 6 && t2.every((id) => id === "automobile"), "miniatures actualisées après changement de secteur", t2.join(","));
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 3. 13 secteurs × 6 directions × 3 formats ---------- */
{
  const { ctx, p, errors } = await open({ width: 1920, height: 1080 });
  await start(p);
  const bad = [];
  let count = 0;
  for (const [, label, id] of SECTORS) {
    await navBtn(p, 0).click().catch(() => {});
    await sector(p, label);
    await p.getByRole("button", { name: /étape suivante/ }).click();
    await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
    for (const dir of DIRS) {
      await p.locator(`input[name=direction][value=${dir}]`).check({ force: true });
      for (const dev of DEVICES) {
        await p.locator("input[name=device]").nth(DEVICES.indexOf(dev)).check({ force: true });
        // Mesurer seulement une fois l'aperçu à la largeur logique du format demandé (1440 / 768 / 390 px).
        await p.waitForFunction((w) => document.querySelector("[role=region][class*=stage]")?.style.width === `${w}px`, { desktop: 1440, tablet: 768, mobile: 390 }[dev], { timeout: 5000 });
        await p.waitForTimeout(120);
        const isLoaded = await loaded(p);
        const m = await stage(p).evaluate(async (root) => {
          const hero = root.querySelector("section");
          const img = hero.querySelector("img[data-demo-photo]");
          const r = (el) => el && el.getBoundingClientRect();
          const t = r(hero.querySelector("[class*=Title]"));
          const a = r(hero.querySelector("[class*=actions]"));
          const h = r(hero);
          const cs = img && getComputedStyle(img);
          // Le mot le plus long du titre tient-il sur une ligne ? (jamais de mot coupé au milieu)
          const tEl = hero.querySelector("[class*=Title]");
          let longWordFits = true;
          if (tEl) {
            const ts = getComputedStyle(tEl);
            const g = document.createElement("canvas").getContext("2d");
            await document.fonts.load(`${ts.fontStyle} ${ts.fontWeight} ${ts.fontSize} ${ts.fontFamily}`, tEl.textContent).catch(() => {});
            g.font = `${ts.fontStyle} ${ts.fontWeight} ${ts.fontSize} ${ts.fontFamily}`;
            const ls = parseFloat(ts.letterSpacing) || 0;
            const widest = Math.max(...tEl.textContent.split(/\s+/).map((w) => g.measureText(ts.textTransform === "uppercase" ? w.toUpperCase() : w).width + ls * w.length));
            longWordFits = widest <= tEl.clientWidth + 1;
            window.__lw = `${Math.round(widest)} > ${tEl.clientWidth} @${ts.fontSize} fit=${ts.getPropertyValue("--fit")}`;
          }
          return {
            dir: root.dataset.dir,
            id: img?.dataset.demoPhoto,
            ratio: img ? img.naturalWidth / img.naturalHeight : 0,
            fit: cs?.objectFit,
            longWordFits,
            lw: window.__lw,
            overlap: !!(t && a && t.left < a.right - 1 && a.left < t.right - 1 && t.top < a.bottom - 1 && a.top < t.bottom - 1),
            outside: [t, a].some((e) => e && (e.left < h.left - 1 || e.right > h.right + 1)),
            // Dépassement réellement visible : les conteneurs qui rognent (overflow, clip-path) ne comptent pas.
            scroll: Math.max(
              ...[hero, root].map((el) => {
                const s = getComputedStyle(el);
                const clips = s.overflowX !== "visible" || s.clipPath !== "none";
                return clips ? 0 : el.scrollWidth - el.clientWidth;
              }),
            ),
            page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        count++;
        const why = [];
        if (m.dir !== dir) why.push(`direction ${m.dir}`);
        if (m.id !== id) why.push(`photo ${m.id}`);
        if (!isLoaded) why.push("non chargée");
        if (m.fit !== "cover" || Math.abs(m.ratio - 16 / 9) > 0.01) why.push("déformation possible");
        if (m.overlap) why.push("titre/boutons se chevauchent");
        if (!m.longWordFits) why.push(`mot du titre coupé (${m.lw})`);
        if (m.outside || m.scroll > 1 || m.page > 0) why.push(`débordement (${m.outside ? "élément hors du hero, " : ""}${m.scroll} px, page ${m.page} px)`);
        if (why.length) bad.push(`${id}/${dir}/${dev} : ${why.join(", ")}`);
      }
    }
  }
  ok(count === 234, "234 rendus vérifiés (13 secteurs × 6 directions × 3 formats)", String(count));
  ok(bad.length === 0, "chaque rendu : bonne photographie, chargée, non déformée, sans chevauchement ni débordement", bad.slice(0, 5).join(" | "));
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 4. Changements rapides de secteur ---------- */
{
  const { ctx, p, errors } = await open();
  await start(p);
  for (const label of ["Commerce", "Immobilier", "Sport et coaching", "Automobile", "Restauration", "Tourisme et hébergement", "Associations"]) {
    await p.getByRole("radio", { name: label, exact: true }).check({ force: true });
  }
  // L'aperçu garde la composition précédente tant que la photographie du dernier secteur n'est pas prête.
  await p.waitForFunction(() => !document.querySelector("[role=status][data-on]") && document.querySelector("[class*=stage] [data-dir] section img[data-demo-photo=associations]"), null, { timeout: 10000 }).catch(() => {});
  ok(await loaded(p), "après 7 changements rapides : photographie chargée");
  ok((await heroImg(p).getAttribute("data-demo-photo")) === "associations", "le dernier secteur choisi l'emporte (pas d'image périmée)");
  const broken = await p.locator("img").evaluateAll((is) => is.filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src")).length);
  ok(broken === 0, "aucune image cassée");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 5. Erreur de chargement : repli sur le visuel géométrique ---------- */
{
  const { ctx, p, errors } = await open(undefined, { beforeGoto: (pg) => pg.route("**/images/simulator/demo/automobile*.webp", (r) => r.abort()) });
  await start(p);
  await sector(p, "Automobile");
  await p.waitForTimeout(800);
  const hero = stage(p).locator("section").first();
  ok((await hero.locator("img[data-demo-photo]").count()) === 0 && (await hero.locator("svg").count()) >= 1, "photo indisponible : visuel géométrique de secours, pas d'image cassée");
  await sector(p, "Commerce");
  ok((await loaded(p)) && (await heroImg(p).getAttribute("data-demo-photo")) === "commerce", "les autres secteurs restent servis normalement");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 6. Priorité des médias personnels ---------- */
{
  const { ctx, p, errors } = await open();
  await start(p);
  await sector(p, "Immobilier");
  const personal = () => stage(p).locator("section").first().locator("img[src^='blob:']");
  for (let i = 0; i < 3; i++) await p.getByRole("button", { name: /étape suivante/ }).click();
  await p.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]").setInputFiles({ name: "perso.png", mimeType: "image/png", buffer: PNG });
  await p.waitForTimeout(500);
  const still = async () => (await personal().count()) === 1 && (await heroImg(p).count()) === 0;
  ok(await still(), "import : la photographie personnelle remplace le visuel sectoriel");
  await navBtn(p, 0).click();
  await sector(p, "Tourisme et hébergement");
  ok(await still(), "changement de secteur : photographie personnelle conservée");
  await navBtn(p, 1).click();
  await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  await p.locator("input[name=direction][value=impact]").check({ force: true });
  ok(await still(), "changement de direction : conservée");
  await navBtn(p, 2).click();
  await p.locator("input[name=palette]").nth(1).check({ force: true });
  ok(await still(), "changement de palette : conservée");
  await p.locator("input[name=fontPair]").nth(2).check({ force: true });
  ok(await still(), "changement de typographie : conservée");
  for (const i of [2, 1, 0]) await p.locator("input[name=device]").nth(i).check({ force: true });
  ok(await still(), "changement de format d'aperçu : conservée");
  await navBtn(p, 3).click();
  ok(await still(), "changement d'étape : conservée");
  await p.getByRole("button", { name: "Revenir au visuel de démonstration" }).click();
  await p.waitForTimeout(400);
  ok((await personal().count()) === 0 && (await heroImg(p).getAttribute("data-demo-photo")) === "tourisme-hebergement", "retour au visuel de démonstration : photographie du secteur actuel (tourisme)");
  ok((await p.locator("[data-demo-visual=tourisme-hebergement]").count()) === 1 && (await p.getByText("Visuel illustratif · généré par IA").count()) >= 1, "étape Contenus : visuel du secteur identifié comme illustration générée par IA");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 7. Mobile 390 : onglet Aperçu ---------- */
{
  const { ctx, p, errors, requests } = await open({ width: 390, height: 844 });
  await start(p);
  await sector(p, "Santé et professions libérales");
  await p.getByRole("group", { name: "Mode d'affichage" }).getByRole("button", { name: "Aperçu" }).click();
  ok(await loaded(p), "mobile : photographie sectorielle chargée dans l'aperçu");
  ok((await heroImg(p).getAttribute("data-demo-photo")) === "sante-professions-liberales", "mobile : bonne association");
  ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, "mobile : aucun défilement horizontal");
  ok(!requests.some((u) => /\/images\/.*\.png(\?|$)/.test(u)), "mobile : aucune requête PNG");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

await browser.close();
console.log(`${passes} OK, ${fails} échec(s)`);
console.log(fails ? `${fails} ÉCHEC(S)` : "TOUT OK");
process.exit(fails ? 1 : 0);
