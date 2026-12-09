// Interface du studio de création (configurateur) : progression, cartes de sélection,
// identité, structure, récapitulatif, aperçu, mobile, responsive.
// Usage : node tests/e2e/simulator-studio.e2e.mjs http://localhost:3210
// Cible OBLIGATOIREMENT le serveur isolé (port 3210, variables d'envoi vides : aucun e-mail possible).
// PLAYWRIGHT_MODULE peut pointer vers une installation temporaire de Playwright.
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

const open = async (viewport, opts = {}) => {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", isMobile: viewport.width < 700, hasTouch: viewport.width < 700, ...opts });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "/simulateur");
  await p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await p.getByRole("button", { name: "Créer ma simulation" }).click();
  return { ctx, p, errors };
};
const nav = (p) => p.getByRole("navigation", { name: "Progression" }).locator("ol");
const title = (p) => p.locator("h2").first().innerText();
const next = async (p, n = 1) => {
  for (let i = 0; i < n; i++) await p.getByRole("button", { name: "Suivant" }).click();
  await p.waitForTimeout(200);
};
const preview = (p) => p.locator("[class*=stage] [data-dir]").first();

/* ---------- 1. En-tête et progression (bureau) ---------- */
{
  const { ctx, p, errors } = await open({ width: 1440, height: 900 });
  ok((await p.locator("h1").innerText()) === "Votre studio de création", "en-tête : « Votre studio de création »");
  ok((await p.getByText("Donnez forme à votre futur site.").count()) === 1, "sans nom : sous-titre d'accompagnement");
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  ok((await p.getByText("Atelier Test", { exact: true }).first().count()) === 1 && (await p.locator("[class*=projectName]").innerText()).includes("Atelier Test"), "nom renseigné : affiché comme projet en cours");
  ok((await p.getByText(/sauvegard/i).count()) === 0, "aucun faux statut de sauvegarde");
  const states = async () => nav(p).getByRole("button").evaluateAll((bs) => bs.map((b) => b.dataset.state));
  ok(JSON.stringify(await states()) === JSON.stringify(["current", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]), "progression : étape 1 courante");
  ok((await nav(p).getByRole("button").nth(0).getAttribute("aria-current")) === "step", "aria-current sur l'étape courante");
  await next(p, 2);
  ok(JSON.stringify((await states()).slice(0, 4)) === JSON.stringify(["done", "done", "current", "upcoming"]), "progression : étapes parcourues / courante / suivante");
  ok((await nav(p).getByRole("button").nth(0).innerText()).includes("Activité") && (await nav(p).getByRole("button").nth(0).locator("svg").count()) === 1, "étape parcourue : marque de validation (pas seulement une couleur)");
  ok(await nav(p).getByRole("button").nth(5).isDisabled(), "règles de navigation conservées : étape non atteinte désactivée");
  await nav(p).getByRole("button").nth(0).click();
  ok((await title(p)) === "Parlez-nous de votre activité", "retour à une étape parcourue depuis la frise");
  ok((await p.getByRole("button", { name: /^Choisir mon style\s*, étape suivante$/ }).count()) === 1, "bouton principal contextuel, nom accessible explicite");
  // Retour à l'introduction : la configuration est conservée
  await p.getByRole("button", { name: "Introduction" }).click();
  ok((await p.getByRole("button", { name: "Créer ma simulation" }).count()) === 1, "« Introduction » ramène au hero");
  await p.getByRole("button", { name: "Créer ma simulation" }).click();
  ok((await p.getByLabel("Nom de l'entreprise").inputValue()) === "Atelier Test", "la configuration est conservée après le retour à l'introduction");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 2. Étape 1 : secteurs ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  const radios = p.locator("fieldset", { hasText: "Secteur d'activité" }).getByRole("radio");
  ok((await radios.count()) === 13, "13 secteurs, chacun un vrai bouton radio");
  const cards = p.locator("[class*=cards] label");
  const iconCount = await cards.evaluateAll((ls) => ls.filter((l) => l.querySelector("svg[aria-hidden=true]")).length);
  ok(iconCount >= 13, "chaque secteur a une icône SVG décorative");
  ok((await p.locator("[class*=cards] img, [class*=cards] [role=img]").count()) === 0 && !/[\u{1F300}-\u{1FAFF}]/u.test(await cards.first().innerText()), "aucun emoji");
  await p.getByRole("radio", { name: "Restauration" }).check({ force: true });
  await p.waitForTimeout(300);
  ok((await p.locator("label[data-selected]", { hasText: "Restauration" }).count()) === 1, "carte sélectionnée identifiable (data-selected + marque)");
  ok((await preview(p).locator("img[data-demo-photo=maison-sienne]").count()) >= 1, "sélection : photographie sectorielle dans l'aperçu");
  const box = await p.locator("fieldset", { hasText: "Secteur d'activité" }).boundingBox();
  ok(box.height < 520, `grille compacte (${Math.round(box.height)} px pour 13 secteurs)`);
  await ctx.close();
}

/* ---------- 3. Étapes 2 et 3 : directions, palettes, couleurs, typographies, logo ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  await next(p);
  await p.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  ok((await p.locator("input[name=direction]").count()) === 6, "6 cartes de direction");
  ok((await p.getByText("Immersif et affirmé").count()) === 1 && (await p.getByText("Structuré et professionnel").count()) === 1, "descriptions courtes des directions");
  for (const [i, id] of [[2, "editorial"], [3, "impact"]]) {
    await p.locator("input[name=direction]").nth(i).check({ force: true });
    await p.waitForTimeout(250);
    ok((await preview(p).getAttribute("data-dir")) === id && (await p.locator("[class*=direction][data-selected]").count()) === 1, `direction ${id} : carte active et aperçu mis à jour`);
  }
  await next(p);
  ok((await title(p)) === "Donnez-lui votre identité", "étape 3 atteinte");
  const palettes = p.locator("fieldset", { hasText: "Palettes" }).getByRole("radio");
  ok((await palettes.count()) === 4, "4 palettes en compositions");
  await palettes.nth(1).check({ force: true });
  await p.waitForTimeout(200);
  const aside = () => p.locator("fieldset", { hasText: "Palettes" }).locator("[class*=legendAside]").innerText();
  ok((await aside()).startsWith("Palette "), "palette appliquée nommée", await aside());
  await p.getByLabel("Couleur principale", { exact: true }).fill("#123456");
  await p.waitForTimeout(200);
  ok((await aside()) === "Palette personnalisée", "couleur modifiée : « Palette personnalisée » clairement indiquée");
  ok((await p.getByLabel(/Couleur principale : sélecteur de couleur/).count()) === 1, "accès au sélecteur de couleur natif, étiqueté");
  await p.getByLabel("Couleur principale", { exact: true }).fill("#fafafa");
  await p.waitForTimeout(200);
  ok((await p.getByText("Contraste insuffisant").count()) > 0 && (await p.getByText(/difficile à lire/).count()) > 0, "contraste : message compréhensible");
  await p.getByRole("button", { name: /^Utiliser #/ }).first().click();
  await p.waitForTimeout(200);
  ok((await p.getByText("Lisible").count()) > 0, "suggestion appliquée : lisible");
  const fonts = p.locator("fieldset", { hasText: "Typographies" }).getByRole("radio");
  ok((await fonts.count()) === 6, "6 typographies");
  ok((await p.locator("[class*=specimen]").count()) === 6 && (await p.getByText("Un texte courant, clair et lisible.").count()) === 6, "échantillons réels (titre et texte courant)");
  await p.getByRole("radio", { name: /Expressive/ }).check({ force: true });
  await p.waitForTimeout(200);
  ok((await p.locator("label[data-selected]", { hasText: "Expressive" }).count()) === 1, "typographie sélectionnée");
  await p.locator("fieldset", { hasText: "Logo" }).locator("input[type=file]").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await p.waitForTimeout(500);
  ok((await p.locator("fieldset", { hasText: "Logo" }).getByText("Votre fichier").count()) === 1 && (await p.getByRole("button", { name: "Supprimer le logo" }).count()) === 1, "logo : aperçu, remplacement et suppression");
  ok((await p.locator("fieldset", { hasText: "Logo" }).getByText(/5 Mo maximum/).count()) === 1, "formats et limite indiqués");
  await ctx.close();
}

/* ---------- 4. Étapes 4 à 6 : contenus, structure (clavier), fonctionnalités ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  await p.getByRole("radio", { name: "Photographie et audiovisuel" }).check({ force: true });
  await next(p, 3);
  for (const t of ["Accroche principale", "Présentation de l'entreprise", "Vos services", "Univers photographique"]) ok((await p.getByRole("heading", { name: t }).count()) === 1, `contenus : groupe « ${t} »`);
  ok((await p.locator("[data-demo-visual=studio-eclipse]").count()) === 1 && (await p.getByText("Visuel illustratif · généré par IA").count()) === 1, "photo principale : visuel de démonstration mis en valeur et identifié");
  ok((await p.getByText(/restent dans votre navigateur/).count()) === 1, "rappel de confidentialité");
  ok((await p.getByText(/Aucune photographie pour l'instant/).count()) === 1, "état vide des photographies complémentaires");
  await next(p);
  ok((await title(p)) === "Construisez votre site", "étape 5 atteinte");
  ok((await p.getByRole("radio", { name: /monopage/ }).count()) === 1 && (await p.locator("fieldset", { hasText: "Type de site" }).locator("svg").count()) >= 5, "types de site en cartes avec icônes");
  await p.getByRole("checkbox", { name: /FAQ/ }).check();
  await p.waitForTimeout(250);
  const order = () => p.locator("ol[class*=sectionList] li").evaluateAll((ls) => ls.map((l) => l.innerText.split("\n").find((x) => x && !/^\d+$/.test(x))));
  const before = await order();
  await p.getByRole("button", { name: "Monter la section FAQ" }).focus();
  await p.keyboard.press("Enter");
  await p.waitForTimeout(250);
  const after = await order();
  ok(after.indexOf("FAQ") === before.indexOf("FAQ") - 1, "réorganisation au clavier (Entrée sur « Monter »)");
  ok((await p.locator("fieldset", { hasText: "Sections de votre site" }).locator("[class*=legendAside]").innerText()).includes("sections actives"), "nombre de sections actives affiché");
  await next(p);
  ok((await title(p)) === "Imaginez ses fonctionnalités", "étape 6 atteinte");
  const cats = p.locator("fieldset", { hasText: "Communication" }).first();
  const asideBefore = await cats.locator("[class*=legendAside]").count();
  await p.getByRole("checkbox", { name: /WhatsApp/ }).check();
  ok((await cats.locator("[class*=legendAside]").innerText()).includes("sélectionnée"), "compteur de fonctionnalités par catégorie", String(asideBefore));
  ok((await p.getByText("Étude personnalisée", { exact: true }).count()) === 6, "besoins avancés : mention « Étude personnalisée »");
  ok((await p.getByText(/ni un prix, ni une garantie/).count()) === 1, "l'étude personnalisée n'est présentée ni comme prix ni comme garantie");
  await ctx.close();
}

/* ---------- 5. Récapitulatif, aperçu agrandi, formats ---------- */
{
  const { ctx, p, errors } = await open({ width: 1440, height: 900 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  await next(p, 6);
  ok((await title(p)) === "Votre projet prend vie.", "récapitulatif : « Votre projet prend vie. »");
  for (const t of ["Entreprise", "Direction artistique", "Palette", "Typographie", "Type de site", "Médias", "Sections", "Fonctionnalités"]) ok((await p.getByRole("button", { name: `Modifier : ${t}` }).count()) === 1, `catégorie « ${t} » modifiable`);
  ok((await p.getByText("Devis personnalisé selon votre projet.").count()) === 1 && !/\d+\s?€/.test(await p.locator("section[aria-label=Configuration]").innerText()), "devis personnalisé, aucun prix");
  ok((await p.getByRole("button", { name: "Recevoir mon devis personnalisé" }).count()) === 1 && (await p.getByRole("button", { name: "Continuer ma personnalisation" }).count()) === 1, "deux actions conservées");
  await p.getByRole("button", { name: "Modifier : Typographie" }).click();
  ok((await title(p)) === "Donnez-lui votre identité", "« Modifier » ramène à l'étape concernée");
  // Formats et aperçu agrandi
  for (const [name, dev] of [[/Tablette/, "tablet"], [/Mobile/, "mobile"], [/Ordinateur/, "desktop"]]) {
    await p.getByRole("radio", { name }).first().check({ force: true });
    await p.waitForTimeout(300);
    ok((await p.locator('[class*="deviceFrame"]').first().getAttribute("data-device")) === dev, `format ${dev} appliqué`);
  }
  ok((await p.getByText("Aperçu en direct").count()) === 1, "indication « Aperçu en direct »");
  await p.getByRole("radio", { name: /Tablette/ }).first().check({ force: true });
  await p.getByRole("button", { name: "Aperçu agrandi" }).click();
  await p.waitForTimeout(300);
  ok((await p.locator("dialog[open]").count()) === 1 && (await p.locator("dialog[open] [class*=deviceFrame]").getAttribute("data-device")) === "tablet", "aperçu agrandi : ouvert, format conservé");
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Fermer l'aperçu", "focus sur « Fermer l'aperçu »");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(200);
  ok((await p.locator("dialog[open]").count()) === 0 && (await p.evaluate(() => document.activeElement?.textContent)) === "Aperçu agrandi", "Échap ferme et rend le focus");
  ok(errors.length === 0, "aucune erreur JavaScript", errors[0]);
  await ctx.close();
}

/* ---------- 6. Mobile : progression compacte, onglets, actions ---------- */
for (const [w, h] of [[390, 844], [320, 568]]) {
  const { ctx, p } = await open({ width: w, height: h }, { deviceScaleFactor: 2 });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  await next(p);
  const txt = (await p.locator("[class*=progressText]").innerText()).replace(/\s+/g, " ");
  ok(txt === "02 / 07 — Votre style", `${w} px : progression compacte « ${txt} »`);
  ok(!(await nav(p).getByRole("button").first().isVisible()), `${w} px : les 7 étapes ne s'affichent pas en ligne`);
  await p.getByRole("button", { name: "Étapes" }).click();
  ok((await p.getByRole("button", { name: "Étapes" }).getAttribute("aria-expanded")) === "true" && (await nav(p).getByRole("button").first().isVisible()), `${w} px : liste des étapes dépliable`);
  await nav(p).getByRole("button").first().click();
  await p.waitForTimeout(200);
  ok((await title(p)) === "Parlez-nous de votre activité" && (await p.getByRole("button", { name: "Étapes" }).getAttribute("aria-expanded")) === "false", `${w} px : accès à une étape parcourue, liste refermée`);
  await p.getByRole("button", { name: "Aperçu", exact: true }).click();
  await p.waitForTimeout(250);
  ok((await p.getByRole("region", { name: /Aperçu du site/ }).isVisible()) && (await p.getByRole("button", { name: "Aperçu", exact: true }).getAttribute("aria-pressed")) === "true", `${w} px : mode Aperçu`);
  await p.getByRole("button", { name: "Personnaliser" }).click();
  ok((await p.getByLabel("Nom de l'entreprise").inputValue()) === "Atelier Test", `${w} px : retour au mode Personnaliser sans perte`);
  ok((await p.getByRole("button", { name: "Retour", exact: true }).isVisible()) && (await p.getByRole("button", { name: /étape suivante/ }).isVisible()), `${w} px : actions de navigation visibles et nommées`);
  // La barre d'actions collante ne masque pas le dernier champ de l'étape
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(200);
  const m = await p.evaluate(() => {
    const items = [...document.querySelectorAll("[class*=stepBody] > *")];
    const last = items[items.length - 1].getBoundingClientRect();
    const navTop = document.querySelector("section[aria-label=Configuration] [class*=stepNav]").getBoundingClientRect().top;
    return { lastBottom: last.bottom, navTop };
  });
  ok(m.lastBottom <= m.navTop + 1, `${w} px : le dernier élément de l'étape reste au-dessus de la barre d'actions`, JSON.stringify(m));
  await ctx.close();
}

/* ---------- 7. Responsive : 10 tailles, débordement et contenus rognés, 7 étapes ---------- */
for (const [w, h] of [[320, 568], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]]) {
  const { ctx, p } = await open({ width: w, height: h });
  await p.getByLabel("Nom de l'entreprise").fill("Atelier Test");
  let worst = { doc: 0, clipped: [] };
  for (let step = 0; step < 7; step++) {
    const r = await p.evaluate(() => {
      const doc = document.documentElement.scrollWidth - innerWidth;
      const clipped = [...document.querySelectorAll("[class*=workspace] *")]
        .filter((el) => {
          if (el.closest("[class*=stage], [class*=thumb], [inert], [class*=srOnly], dialog")) return false;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const cs = getComputedStyle(el);
          if (cs.position === "absolute" && el.tagName === "INPUT") return false;
          return r.right > innerWidth + 1 || r.left < -1;
        })
        .map((el) => el.tagName + "." + String(el.className).slice(0, 40));
      // Contrôle qui dépasse de sa vignette ou chevauche un voisin : contenu rogné ou masqué.
      const inner = (() => {
  const out = [];
  const skip = (el) => el.closest("[class*=stage], [class*=thumb], [inert], dialog");
  // (a) un bouton ou une étiquette qui dépasse de sa vignette, carte ou groupe
  for (const el of document.querySelectorAll("[class*=workspace] button, [class*=workspace] label")) {
    if (skip(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.position === "absolute" || cs.position === "fixed") continue;
    const box = el.parentElement.closest("li, fieldset, [class*=card], [class*=checkRow], [class*=tile]");
    if (!box) continue;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.width > 0 && (r.right > b.right + 1 || r.left < b.left - 1)) out.push("dépasse:" + el.textContent.trim().slice(0, 25));
  }
  // (b) deux éléments voisins d'une même grille ou liste qui se chevauchent
  for (const c of document.querySelectorAll("[class*=workspace] ul, [class*=workspace] ol, [class*=workspace] [class*=cards], [class*=workspace] [class*=optionGrid], [class*=workspace] [class*=colors], [class*=workspace] [class*=directions], [class*=workspace] [class*=tiles]")) {
    if (skip(c)) continue;
    const kids = [...c.children].filter((k) => getComputedStyle(k).position !== "absolute" && k.getBoundingClientRect().width > 0);
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push("chevauchement:" + kids[i].textContent.trim().slice(0, 20));
    }
  }
  return out.slice(0, 3);
})();
      return { doc, clipped: [...clipped, ...inner].slice(0, 3) };
    });
    if (r.doc > worst.doc) worst.doc = r.doc;
    if (r.clipped.length) worst.clipped = r.clipped;
    if (step === 3) {
      await p.locator("fieldset", { hasText: "Photographies complémentaires" }).locator("input[type=file]").last().setInputFiles([1, 2, 3].map((i) => ({ name: `p${i}.png`, mimeType: "image/png", buffer: PNG })));
      await p.waitForTimeout(500);
      step--; // remesure l'étape 4 avec les photographies
      if (worst.photos) { step++; } else { worst.photos = true; continue; }
    }
    if (step < 6) await next(p);
  }
  ok(worst.doc <= 0 && worst.clipped.length === 0, `${w}×${h} : 7 étapes sans débordement ni contenu rogné`, JSON.stringify(worst));
  await ctx.close();
}

/* ---------- 8. Mouvement réduit : aucune animation d'étape ---------- */
{
  const { ctx, p } = await open({ width: 1440, height: 900 }, { reducedMotion: "reduce" });
  const anim = await p.evaluate(() => getComputedStyle(document.querySelector("[class*=stepView]")).animationName);
  ok(anim === "none", "prefers-reduced-motion : transition d'étape désactivée", anim);
  await ctx.close();
}

await browser.close();
console.log(`Résultat : ${passes} réussis, ${fails} échecs`);
process.exit(fails ? 1 : 0);
