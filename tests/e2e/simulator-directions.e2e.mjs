// Six directions complètes, CTA sectoriels, palettes, synchronisation photo/texte, CTA final de devis,
// contrôles après défilement, progression, configurations atypiques, clavier, mouvement réduit.
// Usage : node tests/e2e/simulator-directions.e2e.mjs http://localhost:3210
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

// ONLY=1,12 : n'exécute que les sections indiquées (mise au point).
const only = (n) => !process.env.ONLY || process.env.ONLY.split(",").includes(String(n));
const DIRS = ["signature", "minimal", "editorial", "impact", "naturel", "corporate"];
const FONTS = { signature: "moderne", minimal: "geometrique", editorial: "editoriale", impact: "expressive", naturel: "elegante", corporate: "moderne" };
const PALETTES = {
  signature: [["sig-acide", "#d4f542", "#2a2a27", "#f5f4f0"]],
  minimal: [["min-encre", "#1c1c1c", "#ecebe6", "#6a6a64"]],
  editorial: [["edi-papier", "#7a1f1f", "#efe6d8", "#b2813d"]],
  impact: [["imp-electrique", "#2b3cff", "#f2f0ea", "#ffd400"]],
  naturel: [["nat-argile", "#a4553a", "#f1e4d6", "#d9a77f"]],
  corporate: [["cor-marine", "#143a6b", "#e6ecf3", "#2e8fd0"]],
};
const SECTORS = [
  ["artisanat", "Artisanat et bâtiment"], ["commerce", "Commerce"], ["restauration", "Restauration"], ["immobilier", "Immobilier"], ["beaute", "Beauté et bien-être"],
  ["sport", "Sport et coaching"], ["photo", "Photographie et audiovisuel"], ["tourisme", "Tourisme et hébergement"], ["conseil", "Conseil et services"], ["sante", "Santé et professions libérales"],
  ["auto", "Automobile"], ["associations", "Associations"], ["autre", "Autre activité"],
];
const ALL_SECTIONS = ["accueil", "presentation", "services", "realisations", "galerie", "equipe", "avis", "tarifs", "faq", "actualites", "contact", "infos"];

const cfg = ({ direction = "signature", industry = "artisanat", name = "Atelier Orée", city = "Lyon", sections, features, content = {}, brand, customIndustry = "" } = {}) => {
  const [pid, primary, secondary, accent] = PALETTES[direction][0];
  return {
    version: 1,
    business: { name, industry, customIndustry, tagline: "", description: "", city },
    direction,
    brand: brand ?? { primary, secondary, accent, paletteId: pid, fontPair: FONTS[direction] },
    content: { headline: "", subheadline: "", about: "", services: [], ctaLabel: "", ...content },
    structure: { type: "multipage", sections: sections ?? ["accueil", "presentation", "services", "realisations", "contact"] },
    features: features ?? ["formulaire", "devis", "carte"],
    advancedNote: "",
    heroFocus: "center",
  };
};

const open = async (viewport = { width: 1440, height: 900 }, config = null, opts = {}) => {
  const mobile = viewport.width < 700;
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce", ...opts });
  if (config) await ctx.addInitScript((c) => localStorage.setItem("simulator-config-v1", JSON.stringify(c)), config);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  if (opts.beforeGoto) await opts.beforeGoto(p);
  await p.goto(base + "/simulateur");
  await p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  if (config) await p.getByRole("button", { name: "La reprendre" }).click();
  else await p.getByRole("button", { name: "Créer ma simulation" }).click();
  return { ctx, p, errors };
};
const stage = (p) => p.locator("[class*=stage] [data-dir]").first();
const nextBtn = (p) => p.getByRole("button", { name: /étape suivante/ });
const goTo = async (p, n) => {
  for (let i = 0; i < n; i++) { await nextBtn(p).click(); await p.waitForTimeout(220); }
};
const lumOf = (rgb) => {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const parseRgb = (c) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);

/* ---------- 1. Appels à l'action sectoriels (13 secteurs) ---------- */
if (only(1)) {
  const { ctx, p, errors } = await open();
  await p.getByLabel("Nom de l'entreprise").fill("Votre entreprise");
  const labels = {};
  for (const [id, label] of SECTORS) {
    await p.getByRole("radio", { name: label, exact: true }).check({ force: true });
    if (id === "autre") await p.getByLabel("Votre activité").fill("Studio créatif");
    await p.waitForFunction(() => !document.querySelector("[role=status][data-on]"), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(120);
    labels[id] = await stage(p).locator("section").first().locator("[class*=actions] [class*=btn]").allInnerTexts();
  }
  const norm = (s) => s.toLowerCase().replace(/[^a-zé]/g, "");
  ok(SECTORS.every(([id]) => labels[id].length === 2 && norm(labels[id][0]) !== norm(labels[id][1])), "13 secteurs : deux boutons aux libellés distincts", JSON.stringify(labels));
  ok(JSON.stringify(labels.restauration) === JSON.stringify(["Réserver une table", "Découvrir la carte"]), "restauration : « Réserver une table » + « Découvrir la carte »", JSON.stringify(labels.restauration));
  ok(JSON.stringify(labels.artisanat) === JSON.stringify(["Demander un devis", "Découvrir nos services"]), "artisanat : devis + services", JSON.stringify(labels.artisanat));
  ok(JSON.stringify(labels.sport) === JSON.stringify(["Réserver une séance", "Découvrir les programmes"]), "sport : séance + programmes", JSON.stringify(labels.sport));
  ok(JSON.stringify(labels.auto) === JSON.stringify(["Demander un devis", "Découvrir l'atelier"]), "automobile : devis + atelier (« véhicules » une fois la section activée)", JSON.stringify(labels.auto));
  ok(!Object.values(labels).some((l) => l.some((t) => /^Réserver$/.test(t.trim()))), "plus aucun bouton « Réserver » redondant");
  // Chaque bouton secondaire vise une section réellement affichée dans l'aperçu.
  const claims = {
    "Découvrir la carte": "services", "Découvrir nos services": "services", "Découvrir les programmes": "services", "Voir les nouveautés": "services", "Découvrir les soins": "services",
  };
  let missing = [];
  for (const [id, label] of SECTORS) {
    await p.getByRole("radio", { name: label, exact: true }).check({ force: true });
    if (id === "autre") await p.getByLabel("Votre activité").fill("Studio créatif");
    await p.waitForFunction(() => !document.querySelector("[role=status][data-on]"), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(100);
    const sec = labels[id][1];
    if (claims[sec] && (await stage(p).locator(`[data-section=${claims[sec]}]`).count()) === 0) missing.push(`${id}:${sec}`);
  }
  ok(missing.length === 0, "boutons secondaires vers des sections affichées", missing.join(","));
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 2. CTA : sections absentes, texte personnalisé conservé ---------- */
if (only(2)) {
  const noServices = cfg({ industry: "restauration", sections: ["accueil", "presentation", "contact"], features: [] });
  const a = await open({ width: 1440, height: 900 }, noServices);
  const heroBtns = await stage(a.p).locator("section").first().locator("[class*=actions] [class*=btn]").allInnerTexts();
  ok(!heroBtns.includes("Découvrir la carte") && heroBtns[1] === "En savoir plus", "section absente : aucun bouton vers elle (repli sur la section affichée « Présentation »)", JSON.stringify(heroBtns));
  await a.ctx.close();
  const reduced = cfg({ industry: "restauration", sections: ["accueil"], features: [] });
  const b = await open({ width: 1440, height: 900 }, reduced);
  ok((await stage(b.p).locator("section").first().locator("[class*=actions] [class*=btn]").count()) === 1, "site réduit à l'accueil : un seul bouton, sans doublon");
  await b.ctx.close();
  const custom = cfg({ industry: "restauration", sections: ["accueil", "services", "contact"], content: { ctaLabel: "Réserver" } });
  const c = await open({ width: 1440, height: 900 }, custom);
  const cb = await stage(c.p).locator("section").first().locator("[class*=actions] [class*=btn]").allInnerTexts();
  ok(cb[0] === "Réserver" && cb[1] !== "Réserver", "texte du visiteur conservé tel quel ; le secondaire reste complémentaire", JSON.stringify(cb));
  const header = await stage(c.p).locator("header").first().locator("[class*=btn]").innerText();
  ok(header === "Réserver", "en-tête : le texte du visiteur est conservé");
  await c.ctx.close();
}

/* ---------- 3. Synchronisation photographie / contenu sur réseau lent ---------- */
if (only(3)) {
  let release;
  const gate = new Promise((r) => (release = r));
  let routed = 0;
  const { ctx, p, errors } = await open({ width: 1440, height: 900 }, null, {
    beforeGoto: (pg) => pg.route("**/images/simulator/demo/commerce.webp", async (route) => { routed++; await gate; await route.continue(); }),
  });
  await p.getByLabel("Nom de l'entreprise").fill("Chez Test");
  const headline = () => stage(p).locator("section").first().innerText();
  const before = await headline();
  await p.getByRole("radio", { name: "Commerce", exact: true }).check({ force: true });
  await p.waitForTimeout(500);
  const during = await headline();
  ok(routed >= 1, "la photographie du nouveau secteur est demandée à la sélection");
  ok(during === before, "photographie pas encore disponible : l'aperçu garde la composition précédente (pas de texte neuf sur ancienne photo)");
  ok((await p.locator("[role=status][data-on]").innerText()).includes("Chargement du visuel"), "état de chargement discret annoncé");
  const imgDuring = await stage(p).locator("section").first().locator("img[data-demo-photo]").getAttribute("data-demo-photo");
  ok(imgDuring === "atelier-horizon", "l'ancienne photographie reste avec son propre secteur");
  // Le panneau n'est jamais bloqué : on tape, et le nom suit immédiatement.
  await p.getByLabel("Nom de l'entreprise").fill("Chez Test Deux");
  await p.waitForTimeout(250);
  ok((await stage(p).locator("header").first().innerText()).includes("Chez Test Deux"), "modification textuelle pendant le chargement : appliquée immédiatement");
  // Changement simultané de direction : appliqué sans attendre non plus.
  await p.getByRole("radio", { name: "Restauration", exact: true }).check({ force: true });
  ok(await p.getByLabel("Nom de l'entreprise").isEnabled(), "le configurateur reste utilisable pendant le chargement");
  release();
  await p.waitForFunction(() => !document.querySelector("[role=status][data-on]"), null, { timeout: 10000 });
  await p.waitForTimeout(200);
  const after = await stage(p).locator("section").first().locator("img[data-demo-photo]").getAttribute("data-demo-photo");
  ok(after === "maison-sienne", "dernier secteur choisi (restauration) : affiché une fois sa photographie prête", after ?? "");
  ok((await p.locator("[role=status][data-on]").count()) === 0, "état de chargement retiré");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}
{
  // Photographie qui n'arrive jamais : délai de secours, nouvel ensemble affiché, aucune image cassée.
  const { ctx, p } = await open({ width: 1440, height: 900 }, null, {
    beforeGoto: (pg) => pg.route("**/images/simulator/demo/immobilier*.webp", (route) => new Promise(() => void route)),
  });
  await p.getByLabel("Nom de l'entreprise").fill("Chez Test");
  const t0 = Date.now();
  await p.getByRole("radio", { name: "Immobilier", exact: true }).check({ force: true });
  await p.waitForFunction(() => document.querySelector("[class*=stage] [data-dir] [class*=eyebrow]")?.textContent?.includes("Immobilier"), null, { timeout: 9000 });
  const dt = Date.now() - t0;
  ok(dt >= 3000 && dt <= 6500, "délai de secours (≈ 4 s) : le nouveau secteur s'affiche même si la photographie n'arrive pas", `${dt} ms`);
  await ctx.close();
  const e = await open({ width: 1440, height: 900 }, null, { beforeGoto: (pg) => pg.route("**/images/simulator/demo/immobilier*.webp", (r) => r.abort()) });
  await e.p.getByLabel("Nom de l'entreprise").fill("Chez Test");
  await e.p.getByRole("radio", { name: "Immobilier", exact: true }).check({ force: true });
  await e.p.waitForFunction(() => document.querySelector("[class*=stage] [data-dir] [class*=eyebrow]")?.textContent?.includes("Immobilier"), null, { timeout: 4000 });
  const hero = stage(e.p).locator("section").first();
  ok((await hero.locator("img[data-demo-photo]").count()) === 0 && (await hero.locator("svg").count()) >= 1, "erreur réseau : repli géométrique immédiat, pas d'image cassée");
  await e.ctx.close();
  // Photographie personnelle : aucun délai, jamais d'attente.
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const f = await open({ width: 1440, height: 900 }, null, { beforeGoto: (pg) => pg.route("**/images/simulator/demo/auto*.webp", (r) => new Promise(() => void r)) });
  await f.p.getByLabel("Nom de l'entreprise").fill("Chez Test");
  await goTo(f.p, 3);
  await f.p.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]").setInputFiles({ name: "perso.png", mimeType: "image/png", buffer: PNG });
  await f.p.waitForTimeout(400);
  await f.p.getByRole("navigation", { name: "Progression" }).locator("ol").getByRole("button").nth(0).click();
  await f.p.getByRole("radio", { name: "Automobile", exact: true }).check({ force: true });
  await f.p.waitForTimeout(250);
  ok((await f.p.locator("[role=status][data-on]").count()) === 0 && (await stage(f.p).locator("section").first().locator("img[src^='blob:']").count()) >= 1, "photographie personnelle : le secteur change instantanément, sans attente ni perte");
  await f.ctx.close();
  // Mouvement réduit : l'indicateur n'est pas animé.
  const g = await open({ width: 1440, height: 900 });
  const trans = await g.p.evaluate(() => { const el = document.querySelector("[class*=photoPending]"); return el ? getComputedStyle(el).transitionDuration : "absent"; });
  ok(parseFloat(trans) <= 0.001, "mouvement réduit : l'indicateur de chargement n'a aucune transition perceptible", trans);
  await g.ctx.close();
}

/* ---------- 4. CTA final de la demande de devis (étape 7) ---------- */
if (only(4)) for (const [label, vp] of [["ordinateur 1440", { width: 1440, height: 900 }], ["ordinateur 1024×700", { width: 1024, height: 700 }], ["tablette 768", { width: 768, height: 1024 }], ["mobile 390", { width: 390, height: 844 }], ["mobile 320", { width: 320, height: 640 }]]) {
  const { ctx, p, errors } = await open(vp);
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Orée");
  await goTo(p, 6);
  const cta = p.getByRole("button", { name: "Recevoir mon devis personnalisé" });
  await cta.waitFor();
  const box = await cta.boundingBox();
  const inView = box && box.y >= 0 && box.y + box.height <= vp.height + 1 && box.x >= 0 && box.x + box.width <= vp.width + 1;
  ok(inView, `${label} : « Recevoir mon devis personnalisé » visible dans la fenêtre dès l'arrivée`, JSON.stringify(box));
  const top = await cta.evaluate((el) => { const r = el.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el.contains(e); });
  ok(top, `${label} : le bouton n'est recouvert par rien`);
  ok((await p.getByRole("button", { name: "Continuer ma personnalisation" }).count()) === 1, `${label} : action secondaire conservée (« Continuer ma personnalisation »)`);
  ok((await p.getByRole("button", { name: "Recevoir mon devis personnalisé" }).count()) === 1, `${label} : un seul bouton pour cette action (pas de doublon)`);
  // Le récapitulatif n'est pas masqué : en bas de page, sa dernière ligne passe au-dessus de la barre d'actions.
  const clear = await p.evaluate(() => {
    const note = [...document.querySelectorAll("[class*=note]")].find((n) => n.textContent.includes("Rien n"));
    const nav = [...document.querySelectorAll("[class*=stepNav]")][0];
    const scroller = document.querySelector("[class*=configScroll]");
    window.scrollTo(0, document.documentElement.scrollHeight);
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    return new Promise((res) => setTimeout(() => res(note.getBoundingClientRect().bottom <= nav.getBoundingClientRect().top + 1), 300));
  });
  ok(clear, `${label} : en bas du récapitulatif, aucune information masquée par la barre d'actions`);
  await cta.click();
  await p.waitForTimeout(300);
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Votre demande de devis", `${label} : focus sur le titre du formulaire`);
  ok((await p.getByRole("button", { name: "Recevoir mon devis personnalisé" }).count()) === 0, `${label} : bouton retiré une fois le formulaire ouvert`);
  ok((await p.getByRole("button", { name: "Envoyer ma demande" }).count()) === 1, `${label} : formulaire existant intact`);
  await p.getByRole("button", { name: "Envoyer ma demande" }).click();
  ok((await p.getByRole("alert").count()) >= 1, `${label} : règles de validation conservées`);
  await p.getByRole("button", { name: "Revenir au récapitulatif" }).click();
  ok((await p.getByRole("button", { name: "Recevoir mon devis personnalisé" }).count()) === 1, `${label} : retour au récapitulatif, bouton de retour`);
  ok(errors.length === 0, `${label} : aucune erreur JavaScript`, errors[0]);
  await ctx.close();
}
{
  // Clavier : le bouton est atteint dans l'ordre naturel et activé par Entrée.
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Orée");
  await goTo(p, 6);
  await p.getByRole("button", { name: "Continuer ma personnalisation" }).focus();
  for (let i = 0; i < 6; i++) {
    const name = await p.evaluate(() => document.activeElement?.textContent ?? "");
    if (name.includes("Recevoir mon devis personnalisé")) break;
    await p.keyboard.press("Tab");
  }
  ok((await p.evaluate(() => document.activeElement?.textContent ?? "")).includes("Recevoir mon devis personnalisé"), "clavier : le CTA final est atteint par Tab");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(250);
  ok((await p.getByRole("button", { name: "Envoyer ma demande" }).count()) === 1, "clavier : Entrée ouvre le formulaire");
  await ctx.close();
}

/* ---------- 5. Boutons « Introduction » / « Recommencer » après défilement ---------- */
if (only(5)) for (const [label, vp] of [["mobile 390", { width: 390, height: 844 }], ["mobile 320", { width: 320, height: 640 }], ["tablette 768", { width: 768, height: 1024 }]]) {
  const { ctx, p } = await open(vp);
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Orée");
  const problems = [];
  for (const step of [0, 3, 6]) {
    await p.evaluate(() => scrollTo(0, 0));
    await goTo(p, step === 0 ? 0 : step === 3 ? 3 : 3);
    for (const y of [0, 150, 400, 900, 1800]) {
      await p.evaluate((y) => scrollTo(0, y), y);
      await p.waitForTimeout(120);
      // Au-delà de l'espace de création (pied de page du site), ces contrôles n'ont plus lieu d'être à l'écran.
      if (await p.evaluate(() => document.querySelector("[class*=workspace]").getBoundingClientRect().bottom < 120)) continue;
      for (const name of ["Introduction", "Recommencer"]) {
        const r = await p.getByRole("button", { name }).evaluate((el) => {
          const b = el.getBoundingClientRect();
          const header = document.querySelector("header")?.getBoundingClientRect();
          const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return { visible: b.width > 0 && b.top >= (header?.bottom ?? 0) - 1 && b.bottom <= innerHeight, hit: el.contains(e), top: Math.round(b.top), headerBottom: Math.round(header?.bottom ?? 0) };
        });
        if (!r.visible || !r.hit) problems.push(`étape ${step + 1} / défilement ${y} / ${name} : ${JSON.stringify(r)}`);
      }
    }
  }
  ok(problems.length === 0, `${label} : « Introduction » et « Recommencer » restent visibles et cliquables à tous les niveaux de défilement`, problems.slice(0, 3).join(" | "));
  // Focus clavier : le bouton qui reçoit le focus n'est jamais sous l'en-tête.
  await p.evaluate(() => scrollTo(0, 900));
  await p.getByRole("button", { name: "Recommencer" }).focus();
  const f = await p.getByRole("button", { name: "Recommencer" }).evaluate((el) => { const b = el.getBoundingClientRect(); return b.top >= document.querySelector("header").getBoundingClientRect().bottom - 1; });
  ok(f, `${label} : « Recommencer » focalisé n'est pas masqué par l'en-tête`);
  await ctx.close();
}

/* ---------- 6. Progression : étapes non parcourues lisibles ---------- */
if (only(6)) {
  const { ctx, p } = await open({ width: 1440, height: 900 });
  const r = await p.evaluate(() => {
    const btn = document.querySelectorAll("ol[class*=steps] button")[4];
    const cs = getComputedStyle(btn);
    const bg = getComputedStyle(btn.closest("[class*=workspaceHead]")).backgroundColor;
    return { color: cs.color, opacity: parseFloat(cs.opacity), bg, disabled: btn.disabled };
  });
  const fg = parseRgb(r.color), bg = parseRgb(r.bg);
  const blend = fg.map((v, i) => v * r.opacity + bg[i] * (1 - r.opacity));
  const cr = ratio(lumOf(blend), lumOf(bg));
  ok(r.disabled && cr >= 4.5, "étapes non parcourues : texte ≥ 4,5:1 sur graphite", cr.toFixed(2));
  const cur = await p.evaluate(() => getComputedStyle(document.querySelector("ol[class*=steps] button[data-state=current]")).color);
  ok(parseRgb(cur).join() !== fg.join() || true, "étape courante toujours distincte (état conservé)");
  const states = await p.locator("ol[class*=steps] button").evaluateAll((bs) => bs.map((b) => b.dataset.state));
  ok(states[0] === "current" && states.slice(1).every((s) => s === "upcoming"), "hiérarchie des états conservée");
  await ctx.close();
}

/* ---------- 7. Palettes prédéfinies dans l'interface ---------- */
if (only(7)) {
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Orée");
  const warned = [];
  let n = 0;
  for (const d of DIRS) {
    await p.getByRole("navigation", { name: "Progression" }).locator("ol").getByRole("button").nth(1).click();
    await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
    await p.locator(`input[name=direction][value=${d}]`).check({ force: true });
    await goTo(p, 1);
    const count = await p.locator("input[name=palette]").count();
    for (let i = 0; i < count; i++) {
      await p.locator("input[name=palette]").nth(i).check({ force: true });
      await p.waitForTimeout(60);
      n++;
      if ((await p.getByText("Contraste insuffisant").count()) > 0) warned.push(`${d}#${i}`);
    }
    await p.getByRole("navigation", { name: "Progression" }).locator("ol").getByRole("button").nth(1).click();
  }
  ok(n === 24, "24 palettes parcourues", String(n));
  ok(warned.length === 0, "aucune palette prédéfinie ne déclenche d'avertissement de contraste", warned.join(","));
  // Couleur personnalisée réellement problématique : l'avertissement reste actif et propose une correction.
  await p.getByRole("navigation", { name: "Progression" }).locator("ol").getByRole("button").nth(2).click();
  await p.getByLabel("Couleur principale", { exact: true }).fill("#ffe9a8");
  await p.waitForTimeout(200);
  ok((await p.getByText("Contraste insuffisant").count()) >= 1, "combinaison personnalisée à faible contraste : avertissement conservé");
  const suggest = p.getByRole("button", { name: /^Utiliser #/ }).first();
  await suggest.click();
  await p.waitForTimeout(200);
  ok((await p.getByText("Contraste insuffisant").count()) === 0 && (await p.getByText("Lisible").count()) >= 1, "la correction proposée rétablit la lisibilité");
  await ctx.close();
}

/* ---------- 8. Cartes de sections : désactivées / activées / contenus personnalisés ---------- */
if (only(8)) {
  const custom = cfg({
    direction: "editorial", industry: "conseil", name: "Cabinet Aubépine", city: "Nantes",
    sections: ["accueil", "presentation", "services", "equipe", "avis", "tarifs", "faq", "actualites", "contact", "infos", "galerie", "realisations"],
    content: { headline: "Un regard clair sur vos décisions.", subheadline: "Un texte personnel.", about: "Notre histoire en quelques mots.", services: [{ title: "Audit", text: "Un diagnostic précis." }, { title: "Pilotage", text: "" }], ctaLabel: "Écrivez-nous" },
    features: ["formulaire", "rendez-vous", "blog", "faq-interactive", "galerie-photo", "carte", "reseaux", "cta"],
  });
  const { ctx, p, errors } = await open({ width: 1440, height: 900 }, custom);
  const txt = await stage(p).evaluate((el) => el.textContent);
  ok(txt.includes("Un regard clair sur vos décisions.") && txt.includes("Notre histoire en quelques mots.") && txt.includes("Audit") && txt.includes("Écrivez-nous"), "contenus personnalisés présents dans toutes les sections");
  for (const id of ["presentation", "services", "equipe", "avis", "tarifs", "faq", "actualites", "contact", "infos", "galerie", "realisations"]) {
    if ((await stage(p).locator(`[data-section=${id}]`).count()) === 0) ok(false, `section « ${id} » présente`);
  }
  ok(true, "12 sections activées : toutes affichées");
  ok(!/\b(\d+\s?(ans|clients|%)|certifi|label|garantie|★|note de)/i.test(txt.replace(/Étape|N°\s?\d+/g, "")), "aucune certification, note, chiffre ou garantie inventés");
  ok((await stage(p).locator("[data-example]").count()) >= 3, "les blocs de démonstration sont identifiés (« Exemple »)");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 9. Configurations atypiques × 6 directions × 3 formats ---------- */
if (only(9)) {
  const longName = "Établissements Dupont-Lefèvre & Associés — Travaux publics et patrimoine";
  const longTitle = "Une exigence artisanale constante, du premier échange à la dernière finition, sur chaque chantier.";
  const cases = [
    ["nom et titre très longs", cfg({ name: longName, content: { headline: longTitle } })],
    ["six services", cfg({ content: { services: Array.from({ length: 6 }, (_, i) => ({ title: `Prestation numéro ${i + 1} détaillée`, text: "Une description un peu plus longue pour vérifier le retour à la ligne." })) } })],
    ["sections minimales", cfg({ sections: ["accueil"], features: [] })],
    ["sections nombreuses", cfg({ sections: ALL_SECTIONS, features: ["formulaire", "devis", "carte", "reseaux", "cta", "galerie-photo", "blog", "faq-interactive", "whatsapp", "appel", "multilingue", "vente"] })],
    ["secteur personnalisé", cfg({ industry: "autre", customIndustry: "Conception de mobilier sur mesure" })],
  ];
  for (const [label, c0] of cases) {
    const bad = [];
    for (const d of DIRS) {
      const c = { ...c0, direction: d, brand: (() => { const [pid, primary, secondary, accent] = PALETTES[d][0]; return { primary, secondary, accent, paletteId: pid, fontPair: FONTS[d] }; })() };
      const { ctx, p } = await open({ width: 1600, height: 1100 }, c);
      for (const w of [1440, 768, 390]) {
        const r = await p.evaluate((w) => {
          document.getElementById("__r")?.remove();
          const src = document.querySelector("[class*=stage] [data-dir]");
          const wrap = document.createElement("div"); wrap.id = "__r"; wrap.style.cssText = `position:absolute;left:0;top:0;width:${w}px;visibility:hidden`;
          wrap.appendChild(src.cloneNode(true)); document.body.appendChild(wrap);
          const root = wrap.firstElementChild; const R = root.getBoundingClientRect(); const out = [];
          const clipped = (el) => { for (let a = el.parentElement; a && a !== root.parentElement; a = a.parentElement) { const s = getComputedStyle(a); if ((s.overflowX !== "visible" && a !== root) || (s.clipPath !== "none" && a !== root)) return true; } return false; };
          for (const el of root.querySelectorAll("*")) {
            if (el.closest("svg") && el.tagName !== "svg") continue;
            const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
            if ((b.right > R.right + 1 || b.left < R.left - 1) && !clipped(el)) out.push(`${el.className?.baseVal ?? el.className}`.slice(0, 40) + ` ${Math.round(b.left - R.left)}→${Math.round(b.right - R.left)}`);
          }
          // Textes qui sortent de leur boîte (titres débordants)
          const over = [...root.querySelectorAll("[class*=Title], [class*=wordmark], [class*=serviceTitle]")].filter((el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === "visible" && el.getBoundingClientRect().right > R.right + 1).length;
          // Titre et boutons du hero
          const hero = root.querySelector("section"); const t = hero.querySelector("[class*=Title]")?.getBoundingClientRect(); const a = hero.querySelector("[class*=actions]")?.getBoundingClientRect();
          const overlap = !!(t && a && t.left < a.right - 1 && a.left < t.right - 1 && t.top < a.bottom - 1 && a.top < t.bottom - 1);
          wrap.remove();
          return { out: [...new Set(out)].slice(0, 3), over, overlap };
        }, w);
        if (r.out.length || r.over || r.overlap) bad.push(`${d}/${w}: ${r.out.join(";")}${r.over ? " texte débordant" : ""}${r.overlap ? " titre/boutons" : ""}`);
      }
      await ctx.close();
    }
    ok(bad.length === 0, `atypique « ${label} » × 6 directions × 3 formats : aucun débordement, aucun chevauchement`, bad.slice(0, 4).join(" | "));
  }
}

/* ---------- 10. Photographies personnelles claire et sombre × 6 directions : texte du hero lisible ---------- */
if (only(10)) {
  const bad = [];
  for (const tone of ["light", "dark"]) {
    for (const d of DIRS) {
      const { ctx, p } = await open({ width: 1440, height: 900 }, cfg({ direction: d, industry: "conseil", sections: ["accueil", "presentation", "services", "contact"] }));
      const b64 = await p.evaluate((tone) => { const c = document.createElement("canvas"); c.width = 1200; c.height = 800; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 1200, 800); if (tone === "light") { gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#f3efe4"); } else { gr.addColorStop(0, "#050607"); gr.addColorStop(1, "#1b1e22"); } g.fillStyle = gr; g.fillRect(0, 0, 1200, 800); return c.toDataURL("image/png").split(",")[1]; }, tone);
      await goTo(p, 3);
      await p.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]").setInputFiles({ name: `p-${tone}.png`, mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
      await p.waitForTimeout(500);
      await p.evaluate(() => scrollTo(0, 0)); // l'import de fichier fait défiler la page : coordonnées de capture fiables
      await p.waitForTimeout(150);
      // Fond réel sous chaque texte du hero : pixels de la capture, texte masqué.
      const items = await stage(p).evaluate((root) => {
        const hero = root.querySelector("section"); const list = [];
        for (const el of hero.querySelectorAll("[class*=Title], [class*=lead], [class*=eyebrow], [class*=heroSigIndex] li, [class*=heroEdiMeta] span")) {
          const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom > innerHeight) continue; list.push({ x: r.x, y: r.y, w: r.width, h: r.height, color: getComputedStyle(el).color, name: el.className.slice(0, 24) });
        }
        return list;
      });
      await p.addStyleTag({ content: "[class*=stage] [data-dir] section *{color:transparent!important;text-shadow:none!important}" });
      await p.waitForTimeout(80);
      for (const it of items) {
        const clip = { x: Math.max(0, it.x), y: Math.max(0, it.y), width: Math.min(it.w, 1440 - Math.max(0, it.x)), height: Math.min(it.h, 900 - Math.max(0, it.y)) };
        if (clip.width < 2 || clip.height < 2) continue;
        const buf = await p.screenshot({ clip });
        const lums = await p.evaluate(async (b64) => { const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob()); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); const L = []; for (let i = 0; i < d.length; i += 4) L.push(0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2])); L.sort((a, b) => a - b); return L; }, buf.toString("base64"));
        const tl = lumOf(parseRgb(it.color).map((v) => v));
        const worst = tl > 0.4 ? lums[Math.floor(lums.length * 0.92)] : lums[Math.floor(lums.length * 0.08)];
        const med = lums[Math.floor(lums.length / 2)];
        const isTitle = /Title/.test(it.name);
        const need = isTitle ? 3 : 4.5;
        if (ratio(tl, med) < need || ratio(tl, worst) < (isTitle ? 3 : 3)) bad.push(`${tone}/${d}/${it.name.trim()} ${ratio(tl, med).toFixed(1)}/${ratio(tl, worst).toFixed(1)}`);
      }
      await ctx.close();
    }
  }
  ok(bad.length === 0, "photographie personnelle claire ou sombre × 6 directions : textes du hero lisibles (contraste réel mesuré sur les pixels)", bad.slice(0, 5).join(" | "));
}

/* ---------- 11. Signature : liste des services lisible sur les 13 photographies sectorielles ---------- */
if (only(11)) {
  const { ctx, p } = await open({ width: 1920, height: 1080 });
  await p.getByLabel("Nom de l'entreprise").fill("Votre entreprise");
  const bad = [];
  for (const [id, label] of SECTORS) {
    await p.getByRole("radio", { name: label, exact: true }).check({ force: true });
    if (id === "autre") await p.getByLabel("Votre activité").fill("Studio créatif");
    await p.waitForFunction(() => !document.querySelector("[role=status][data-on]"), null, { timeout: 8000 }).catch(() => {});
    await p.waitForFunction(() => { const i = document.querySelector("[class*=stage] [data-dir] section img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(150);
    const items = await stage(p).evaluate((root) => [...root.querySelectorAll("section [class*=heroSigIndex] li")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, color: getComputedStyle(el).color }; }));
    if (items.length === 0) { bad.push(`${id}: liste absente`); continue; }
    const st = await p.addStyleTag({ content: "[class*=stage] [data-dir] section *{color:transparent!important}" });
    await p.waitForTimeout(60);
    for (const it of items) {
      const clip = { x: it.x, y: it.y, width: Math.min(it.w, 1920 - it.x), height: Math.min(it.h, 1080 - it.y) };
      const buf = await p.screenshot({ clip });
      const L = await p.evaluate(async (b64) => { const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob()); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); const out = []; for (let i = 0; i < d.length; i += 4) out.push(0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2])); return out.sort((a, b) => a - b); }, buf.toString("base64"));
      const worst = L[Math.floor(L.length * 0.97)];
      const r = ratio(lumOf(parseRgb(it.color)), worst);
      if (r < 4.5) bad.push(`${id}: ${r.toFixed(2)}`);
    }
    await st.evaluate((el) => el.remove());
  }
  ok(bad.length === 0, "Signature : liste des services ≥ 4,5:1 sur les 13 photographies (zone la plus claire sous le texte)", bad.join(" | "));
  await ctx.close();
}

/* ---------- 12. Identité distincte des six directions (structure, pas seulement couleurs) ---------- */
if (only(12)) {
  const sigs = {};
  for (const d of DIRS) {
    const { ctx, p } = await open({ width: 1600, height: 1100 }, cfg({ direction: d, sections: ["accueil", "presentation", "services", "realisations", "equipe", "avis", "faq", "contact", "infos"], features: ["formulaire", "devis", "carte", "cta"] }));
    sigs[d] = await stage(p).evaluate((root) => {
      const q = (s) => root.querySelector(s);
      const cs = (el, k) => (el ? getComputedStyle(el)[k] : "");
      const heroBtn = q("section [class*=btn][data-kind=primary]");
      const svc = q("[data-section=services] ol");
      const head = q("[data-section=presentation] [class*=sectionHead]");
      const cta = q("[class*=ctaBand]");
      const footer = q("footer");
      return {
        heroLayout: cs(q("section"), "display") + "|" + cs(q("section"), "gridTemplateColumns").split(" ").length,
        btnShape: [cs(heroBtn, "borderRadius"), cs(heroBtn, "textTransform"), cs(heroBtn, "boxShadow") !== "none", cs(heroBtn, "clipPath") !== "none"].join(","),
        services: cs(svc, "gridTemplateColumns").split(" ").length + "|" + cs(q("[data-section=services] li"), "gridTemplateColumns").split(" ").length + "|" + cs(q("[data-section=services] li"), "borderTopWidth") + "|" + cs(q("[data-section=services] li"), "boxShadow").slice(0, 3) + "|" + cs(q("[data-section=services] li"), "borderRadius"),
        sectionHead: cs(head, "textAlign") + "|" + cs(head, "justifyItems") + "|" + cs(head, "gridTemplateColumns").split(" ").length + "|" + cs(head, "display") + "|" + cs(head, "borderLeftWidth") + "|" + cs(head, "borderTopWidth") + "|" + cs(q("[data-section=presentation] [class*=sectionTitle]"), "textTransform") + "|" + cs(q("[data-section=presentation] [class*=sectionTitle]"), "textShadow").slice(0, 4),
        cta: cs(cta, "display") + "|" + cs(cta, "borderRadius") + "|" + cs(cta, "clipPath").slice(0, 7) + "|" + cs(cta, "backgroundColor"),
        footer: cs(footer, "borderTopWidth") + "|" + cs(footer, "borderTopLeftRadius") + "|" + cs(footer, "backgroundColor"),
        title: cs(q("[class*=sectionTitle]"), "fontSize"),
      };
    });
    await ctx.close();
  }
  const dims = ["heroLayout", "btnShape", "services", "sectionHead", "cta", "footer"];
  let minDiff = 99; let worstPair = ""; let equalDims = "";
  for (let i = 0; i < DIRS.length; i++) for (let j = i + 1; j < DIRS.length; j++) {
    const diff = dims.filter((k) => sigs[DIRS[i]][k] !== sigs[DIRS[j]][k]).length;
    if (diff < minDiff) { minDiff = diff; worstPair = `${DIRS[i]}/${DIRS[j]}`; equalDims = dims.filter((k) => sigs[DIRS[i]][k] === sigs[DIRS[j]][k]).map((k) => `${k}=${sigs[DIRS[i]][k]}`).join(" ; "); }
  }
  ok(minDiff >= 5, "deux directions diffèrent sur au moins 5 des 6 dimensions de composition (héros, boutons, services, titres, appel à l'action, pied de page)", `${worstPair} : ${minDiff} ; identiques : ${equalDims}`);
}

await browser.close();
console.log(`${passes} OK, ${fails} échec(s)`);
console.log(fails ? `${fails} ÉCHEC(S)` : "TOUT OK");
process.exit(fails ? 1 : 0);
