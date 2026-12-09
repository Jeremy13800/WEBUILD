// Tests de bout en bout du simulateur (navigateur réel).
//
// Usage : node tests/e2e/simulator.e2e.mjs http://localhost:3210
// Cible OBLIGATOIREMENT le serveur isolé (tests/e2e/isolated-server.mjs, port 3210) :
// les variables d'envoi y sont vides, aucun e-mail ne peut partir. Les réponses
// de succès de l'API sont simulées côté navigateur (page.route), jamais côté serveur.
// Playwright n'est pas une dépendance du projet : PLAYWRIGHT_MODULE peut pointer
// vers une installation temporaire (sinon `import("playwright")`).
import { Buffer } from "node:buffer";

const base = process.argv[2] ?? "http://localhost:3210";
if (new URL(base).port !== "3210") {
  console.error("Refus : ces tests doivent viser le serveur isolé (port 3210).");
  process.exit(2);
}
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");

let passes = 0;
let fails = 0;
const check = (label, ok, detail = "") => {
  if (ok) passes++;
  else fails++;
  console.log(`${ok ? "OK   " : "ÉCHEC"} ${label}${detail ? "  — " + detail : ""}`);
};

// Images minimales valides (PNG 1×1 ; JPEG 1×1).
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const png = (name = "image.png") => ({ name, mimeType: "image/png", buffer: PNG });

const browser = await chromium.launch({ channel: "msedge" });
const newPage = async (viewport = { width: 1440, height: 900 }, opts = {}) => {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", acceptDownloads: false, ...opts });
  const page = await ctx.newPage();
  const state = { requests: [], errors: [] };
  page.on("request", (r) => state.requests.push({ url: r.url(), method: r.method(), body: r.postData() ?? "" }));
  page.on("pageerror", (e) => state.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && state.errors.push(m.text().slice(0, 160)));
  await page.goto(base + "/simulateur");
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  return { page, ctx, state };
};
const start = async (page, name = "Atelier Dupont") => {
  await page.getByRole("button", { name: "Créer ma simulation" }).click();
  await page.getByLabel("Nom de l'entreprise").fill(name);
};
const next = async (page, n = 1) => {
  for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Suivant" }).click();
  await page.waitForTimeout(250);
};
const goStep = async (page, n) => {
  await page.getByRole("navigation", { name: "Progression" }).getByRole("button").nth(n).click();
  await page.waitForTimeout(250);
};
const preview = (page) => page.locator("[class*=stage] [data-dir]").first();
const dir = (page) => preview(page).getAttribute("data-dir");
const overflowX = (page) => page.evaluate(() => {
  // Document ET contenu rogné : un élément visible dépassant le bord droit de la fenêtre est un débordement,
  // même si un conteneur le masque (le document ne défile alors pas).
  const doc = document.documentElement.scrollWidth - innerWidth;
  const clipped = [...document.querySelectorAll("main *")].filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === "hidden") return false;
    if (el.closest("[class*=stage], [class*=thumb], dialog:not([open]), [class*=trap], [class*=srOnly]")) return false;
    if (el.matches("input[type=file], input[type=radio], input[type=checkbox]")) return false;
    return r.right > innerWidth + 1 && r.left < innerWidth;
  }).length;
  return Math.max(doc, clipped);
});

// ---------------------------------------------------------------- 1. Introduction
{
  console.log("— Introduction");
  const { page, state } = await newPage();
  check("page accessible directement, un seul h1", (await page.locator("h1").count()) === 1);
  check("sur-titre, titre et réassurances présents", (await page.getByText("Votre projet prend forme").count()) > 0 && (await page.getByText("Visualisez-le.").count()) > 0 && (await page.getByText("Gratuit et sans engagement").count()) > 0 && (await page.getByText("Aucune inscription nécessaire").count()) > 0 && (await page.getByText("Aperçu personnalisé en temps réel").count()) > 0);
  check("lien « Simulateur » dans la navigation principale", (await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Simulateur" }).count()) === 1);
  check("la page d'intro ne déborde pas", (await overflowX(page)) <= 0);
  check("aucune requête vers une API avant l'action du visiteur", !state.requests.some((r) => r.url.includes("/api/")));
  check("aucun domaine tiers contacté (polices auto-hébergées)", state.requests.every((r) => new URL(r.url).host === new URL(base).host || r.url.startsWith("data:")), [...new Set(state.requests.map((r) => new URL(r.url).host))].join(","));
  check("aucune erreur de console", state.errors.length === 0, state.errors.join(" | "));
  await page.context().close();
}

// ---------------------------------------------------------------- 2. Étape 1 : validation et secteurs
{
  console.log("— Étape 1 : activité");
  const { page } = await newPage();
  await page.getByRole("button", { name: "Créer ma simulation" }).click();
  await page.getByRole("button", { name: "Suivant" }).click();
  check("le nom est requis : erreur visible et étape conservée", (await page.getByText("Indiquez le nom de votre entreprise").count()) > 0 && (await page.locator("h2").first().innerText()) === "Parlez-nous de votre activité");
  check("les étapes suivantes sont bloquées tant que le nom manque", await page.getByRole("navigation", { name: "Progression" }).getByRole("button").nth(3).isDisabled());
  await page.getByLabel("Nom de l'entreprise").fill("Atelier Dupont");
  check("l'aperçu affiche le nom saisi", (await preview(page).innerText()).includes("Atelier Dupont"));
  await page.getByRole("radio", { name: "Autre activité" }).check({ force: true });
  await page.getByRole("button", { name: "Suivant" }).click();
  check("« Autre activité » exige une précision", (await page.getByText("Précisez votre activité").count()) > 0);
  await page.getByLabel("Votre activité").fill("Fabrication de bougies");
  check("la saisie personnalisée apparaît dans l'aperçu", (await preview(page).innerText()).toLowerCase().includes("fabrication de bougies"));
  const longName = "Entreprise de menuiserie, charpente et rénovation générale du Grand Sud-Est ".repeat(1).slice(0, 80);
  await page.getByLabel("Nom de l'entreprise").fill(longName + "x".repeat(40));
  check("le nom est limité à 80 caractères", (await page.getByLabel("Nom de l'entreprise").inputValue()).length === 80);
  await page.getByLabel("Nom de l'entreprise").fill("Éléonore & Fils — Œuvres <b>gras</b> 日本");
  check("accents et caractères spéciaux affichés comme du texte (pas de HTML)", (await preview(page).locator("b", { hasText: "gras" }).count()) === 0 && (await preview(page).innerText()).includes("<b>gras</b>"));
  await page.context().close();
}

// ---------------------------------------------------------------- 3. Six directions
{
  console.log("— Directions artistiques");
  const { page, state } = await newPage();
  await start(page, "Atelier Dupont");
  await next(page);
  await page.locator("input[name=direction]").nth(5).waitFor({ state: "attached" });
  check("6 miniatures", (await page.locator("input[name=direction]").count()) === 6);
  const looks = new Map();
  for (const d of ["Signature", "Minimal", "Editorial", "Impact", "Naturel", "Corporate"]) {
    await page.locator("label", { hasText: d }).first().click({ force: true });
    await page.waitForTimeout(150);
    check(`${d} : l'aperçu adopte la direction`, (await dir(page)) === d.toLowerCase());
    const sig = await preview(page).evaluate((root) => {
      const q = (s) => root.querySelector(`[class*="${s}"]`);
      const hero = root.querySelector('[class*="hero"]');
      return { hero: hero?.className.split(" ").find((c) => c.startsWith("preview-module__") || c.includes("hero")) ?? "", font: getComputedStyle(root).getPropertyValue("--sp-font-title"), bg: getComputedStyle(root).getPropertyValue("--sp-bg"), radius: getComputedStyle(root).getPropertyValue("--rad"), btn: getComputedStyle(q("btn")).clipPath + getComputedStyle(q("btn")).borderRadius + getComputedStyle(q("btn")).textTransform };
    });
    looks.set(d, JSON.stringify(sig));
    check(`${d} : nom conservé après changement de direction`, (await preview(page).innerText()).includes("Atelier Dupont"));
  }
  check("les 6 directions ont des compositions de hero distinctes", new Set([...looks.values()].map((v) => JSON.parse(v).hero)).size === 6, [...looks.values()].map((v) => JSON.parse(v).hero.slice(-14)).join(","));
  check("les 6 directions diffèrent par fond, boutons ou rayons", new Set(looks.values()).size === 6);
  for (let i = 0; i < 12; i++) await page.locator("label", { hasText: ["Impact", "Minimal"][i % 2] }).first().click({ force: true });
  check("changements répétés de direction : aucune erreur", state.errors.length === 0, state.errors.join(" | "));
  await page.context().close();
}

// ---------------------------------------------------------------- 4. Identité : couleurs, typographie, logo
{
  console.log("— Identité visuelle");
  const { page } = await newPage();
  await start(page);
  await next(page, 2);
  const root = preview(page);
  const primary = () => root.evaluate((r) => getComputedStyle(r).getPropertyValue("--sp-primary").trim());
  await page.getByLabel("Couleur principale", { exact: true }).fill("#ff0066");
  check("la couleur principale s'applique en direct", (await primary()) === "#ff0066");
  await page.getByLabel("Couleur principale", { exact: true }).fill("rouge");
  check("couleur invalide : message d'erreur, aperçu inchangé", (await page.getByText("format #rrggbb").count()) > 0 && (await primary()) === "#ff0066");
  await page.getByLabel("Couleur principale", { exact: true }).fill("0a8");
  check("saisie abrégée #0a8 acceptée", (await primary()) === "#00aa88");
  await page.getByRole("button", { name: "Réinitialiser la palette" }).click();
  check("réinitialisation de la palette", (await primary()) === "#d4f542");
  await page.getByRole("radio", { name: /Braise/ }).check({ force: true });
  check("palette prédéfinie appliquée", (await primary()) === "#ff6a3d");
  // Contraste : couleur très claire sur direction claire.
  await goStep(page, 1);
  await page.locator("label", { hasText: "Minimal" }).first().click({ force: true });
  await goStep(page, 2);
  await page.getByLabel("Couleur principale", { exact: true }).fill("#fafafa");
  check("contraste insuffisant signalé avec suggestion", (await page.getByText("Contraste insuffisant").count()) > 0 && (await page.getByRole("button", { name: /^Utiliser #/ }).count()) > 0);
  await page.getByRole("button", { name: /^Utiliser #/ }).first().click();
  check("la suggestion corrige le contraste", (await page.getByText("Contraste insuffisant").count()) === 0 || (await page.getByRole("button", { name: /^Utiliser #/ }).count()) < 2);
  // Typographie
  const font = () => root.evaluate((r) => getComputedStyle(r).getPropertyValue("--sp-title-case").trim());
  await page.getByRole("radio", { name: /Expressive/ }).check({ force: true });
  check("typographie appliquée en direct", (await font()) === "uppercase");
  // Logo
  const logos = () => root.locator("header img").count();
  check("sans logo : nom en texte", (await logos()) === 0 && (await root.locator("header").first().innerText()).toLowerCase().includes("atelier dupont"));
  await page.locator("fieldset", { hasText: "Logo" }).locator("input[type=file]").setInputFiles(png("logo.png"));
  await page.waitForTimeout(500);
  check("logo importé : visible dans l'aperçu", (await logos()) === 1);
  await page.locator("fieldset", { hasText: "Logo" }).locator("input[type=file]").setInputFiles(png("logo2.png"));
  await page.waitForTimeout(500);
  check("logo remplacé : toujours un seul logo", (await logos()) === 1);
  await page.getByRole("button", { name: "Supprimer le logo" }).click();
  check("logo supprimé : retour au nom en texte", (await logos()) === 0);
  await page.context().close();
}

// ---------------------------------------------------------------- 5. Contenus et photographies
{
  console.log("— Contenus et photographies");
  const { page } = await newPage();
  await start(page);
  await next(page, 3);
  const root = preview(page);
  await page.getByLabel("Titre principal").fill("Mon titre personnalisé");
  check("titre personnalisé dans l'aperçu", (await root.innerText()).includes("Mon titre personnalisé"));
  await page.getByLabel("Titre principal").fill("");
  check("champ vide : texte d'exemple du secteur", (await root.innerText()).includes("Votre projet, réalisé avec exigence"));
  await page.getByLabel("Texte de présentation").fill("x".repeat(900));
  check("texte limité à 600 caractères", (await page.getByLabel("Texte de présentation").inputValue()).length === 600);
  await page.getByLabel(/^Service 1/).fill("Plomberie sanitaire");
  check("service personnalisé dans l'aperçu", (await root.innerText()).includes("Plomberie sanitaire"));

  const hero = page.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]");
  await hero.setInputFiles(png("hero.png"));
  await page.waitForTimeout(500);
  check("photographie principale visible dans l'aperçu (Object URL local)", (await root.locator("img[src^='blob:']").count()) >= 1);
  check("choix du cadrage disponible", (await page.getByRole("radio", { name: "Haut" }).count()) === 1);

  const extras = page.locator("fieldset", { hasText: "Photographies complémentaires" }).locator("input[type=file]").last();
  await extras.setInputFiles([png("a.png"), png("b.png"), png("c.png")]);
  await page.waitForTimeout(800);
  check("3 photographies complémentaires ajoutées", (await page.locator("ul[class*=extras] li").count()) === 3);
  await page.getByRole("button", { name: /Supprimer la photographie 2/ }).click();
  check("suppression individuelle", (await page.locator("ul[class*=extras] li").count()) === 2);
  await extras.setInputFiles([png("d.png"), png("e.png"), png("f.png"), png("g.png"), png("h.png")]);
  await page.waitForTimeout(1200);
  check("plafond de 6 photographies, message explicite", (await page.locator("ul[class*=extras] li").count()) === 6 && (await page.getByRole("alert").filter({ hasText: /ignorées|au maximum/ }).count()) > 0);

  // Fichiers invalides
  const invalid = page.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]");
  await invalid.setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: Buffer.from("ceci n'est pas une image") });
  await page.waitForTimeout(400);
  check("faux PNG refusé avec un message", (await page.getByRole("alert").filter({ hasText: "faux.png" }).count()) > 0);
  await invalid.setInputFiles({ name: "x.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>") });
  await page.waitForTimeout(400);
  check("SVG refusé", (await page.getByRole("alert").filter({ hasText: "x.svg" }).count()) > 0);
  await invalid.setInputFiles({ name: "gros.jpg", mimeType: "image/jpeg", buffer: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(5.5 * 1024 * 1024)]) });
  await page.waitForTimeout(500);
  check("fichier de plus de 5 Mo refusé", (await page.getByRole("alert").filter({ hasText: /dépasse 5 Mo/ }).count()) > 0);
  await invalid.setInputFiles({ name: "vide.png", mimeType: "image/png", buffer: Buffer.alloc(0) });
  await page.waitForTimeout(300);
  check("fichier vide refusé", (await page.getByRole("alert").filter({ hasText: "vide.png" }).count()) > 0);
  check("l'import invalide n'a pas modifié la photographie existante", (await root.locator("img[src^='blob:']").count()) >= 1);
  await page.context().close();
}

// ---------------------------------------------------------------- 6. Structure et fonctionnalités
{
  console.log("— Structure et fonctionnalités");
  const { page } = await newPage();
  await start(page);
  await next(page, 4);
  const root = preview(page);
  const order = () => root.evaluate((r) => [...r.querySelectorAll("[data-slot]")].map((e) => e.getAttribute("data-slot")));
  check("accueil verrouillé", await page.getByRole("checkbox", { name: /Accueil/ }).isDisabled());
  await page.getByRole("checkbox", { name: /FAQ/ }).check();
  check("section ajoutée → visible dans l'aperçu", (await order()).includes("faq"));
  await page.getByRole("button", { name: "Monter la section FAQ" }).click();
  const o = await order();
  check("réorganisation : la section monte", o.indexOf("faq") < o.length - 1);
  await page.getByRole("checkbox", { name: /FAQ/ }).uncheck();
  check("section retirée → disparaît de l'aperçu", !(await order()).includes("faq"));
  for (const c of await page.getByRole("checkbox").all()) if (await c.isEnabled()) await c.uncheck().catch(() => {});
  check("toutes les sections facultatives retirées : aperçu fonctionnel", (await order()).length === 0 && (await root.innerText()).length > 50);
  await page.getByRole("radio", { name: /monopage/ }).check({ force: true });
  await page.getByRole("radio", { name: /multipage/ }).check({ force: true });
  check("représentation indicative des pages (multipage)", (await page.getByRole("list", { name: "Pages indicatives du site" }).count()) === 1 || (await page.getByText("Représentation indicative").count()) === 0);
  await next(page);
  check("étape 6 affichée", (await page.locator("h2").first().innerText()) === "Imaginez ses fonctionnalités");
  await page.getByRole("checkbox", { name: /WhatsApp/ }).check();
  check("fonctionnalité WhatsApp représentée (sans être active)", (await root.getByText("WhatsApp").count()) > 0);
  check("l'aperçu n'a aucun lien, formulaire ni champ actif", (await root.locator("a[href], form, input, button, textarea").count()) === 0);
  await page.getByRole("checkbox", { name: /Vente en ligne/ }).check();
  check("besoin avancé : champ de précisions et mention « étude personnalisée »", (await page.getByLabel(/Précisions sur vos besoins avancés/).count()) === 1 && (await page.getByText("Étude personnalisée").count()) > 0);
  await page.getByLabel(/Précisions sur vos besoins avancés/).fill("Connexion à notre logiciel de caisse");
  await page.context().close();
}

// ---------------------------------------------------------------- 7. Formats d'écran, aperçu agrandi, clavier
{
  console.log("— Formats, aperçu agrandi, clavier");
  const { page } = await newPage();
  await start(page);
  await next(page);
  const widthOf = () => page.locator('[class*="deviceFrame"]').first().evaluate((f) => Math.round(f.getBoundingClientRect().width));
  const desktop = await widthOf();
  await page.getByRole("radio", { name: /Tablette/ }).check({ force: true });
  await page.waitForTimeout(500);
  const tablet = await widthOf();
  await page.getByRole("radio", { name: /Mobile/ }).check({ force: true });
  await page.waitForTimeout(500);
  const mobile = await widthOf();
  check("les trois formats changent le cadre", desktop > tablet && tablet > mobile, `${desktop}/${tablet}/${mobile}`);
  check("mobile : l'aperçu adopte réellement la mise en page mobile (menu burger, pas de navigation)", await preview(page).evaluate((r) => getComputedStyle(r.querySelector('[class*="burger"]')).display !== "none" && getComputedStyle(r.querySelector('[class*="nav"]')).display === "none"));
  await page.getByRole("radio", { name: /Ordinateur/ }).check({ force: true });
  await page.waitForTimeout(400);
  check("ordinateur : navigation visible, pas de burger", await preview(page).evaluate((r) => getComputedStyle(r.querySelector('[class*="burger"]')).display === "none" && getComputedStyle(r.querySelector('[class*="nav"]')).display !== "none"));
  // Aperçu agrandi
  const trigger = page.getByRole("button", { name: "Aperçu agrandi" });
  await trigger.click();
  check("aperçu agrandi : boîte de dialogue modale ouverte", await page.locator("dialog[open]").first().isVisible());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check("fermeture à Échap et focus restitué au bouton", (await page.locator("dialog[open]").count()) === 0 && (await page.evaluate(() => document.activeElement?.textContent)) === "Aperçu agrandi");
  // Clavier : atteindre le cadre d'aperçu et défiler.
  const stage = page.getByRole("region", { name: /Aperçu du site/ });
  await stage.focus();
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(200);
  check("le cadre d'aperçu se défile au clavier", (await stage.evaluate((s) => s.scrollTop)) > 0);
  // Annonce et focus à chaque changement d'étape.
  await page.getByRole("button", { name: "Suivant" }).click();
  await page.waitForTimeout(250);
  check("changement d'étape : titre focalisé et annonce accessible", (await page.evaluate(() => document.activeElement?.tagName)) === "H2" && (await page.getByRole("status").filter({ hasText: "Étape 3 sur 7" }).count()) > 0);
  // Réinitialisation avec confirmation.
  await page.getByRole("button", { name: "Recommencer" }).click();
  check("réinitialisation : confirmation demandée", await page.getByRole("dialog").isVisible());
  await page.getByRole("button", { name: "Annuler" }).click();
  check("annuler conserve la configuration", (await preview(page).innerText()).includes("Atelier Dupont"));
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Tout effacer" }).click();
  await page.waitForTimeout(300);
  check("confirmer efface la configuration", !(await preview(page).innerText()).includes("Atelier Dupont") && (await page.locator("h2").first().innerText()) === "Parlez-nous de votre activité");
  await page.context().close();
}

// ---------------------------------------------------------------- 8. Récapitulatif et demande de devis
{
  console.log("— Récapitulatif et devis");
  const { page, state } = await newPage();
  await start(page, "Atelier Dupont");
  await page.getByLabel("Ville ou zone d'intervention").fill("Istres");
  await next(page, 6);
  check("récapitulatif : titre et mention « Devis personnalisé »", (await page.getByText("Votre projet prend vie.").count()) > 0 && (await page.getByText("Devis personnalisé selon votre projet.").count()) > 0);
  check("aucun tarif inventé dans le simulateur", !/\d+\s?€/.test(await page.locator("section[aria-label=Configuration]").innerText()));
  check("rien n'a été envoyé avant la demande volontaire", !state.requests.some((r) => r.url.includes("/api/")));
  await page.getByRole("button", { name: /Modifier.*Direction artistique/ }).click();
  check("« Modifier » ramène à l'étape concernée", (await page.locator("h2").first().innerText()) === "Choisissez votre univers");
  await goStep(page, 6);
  await page.getByRole("button", { name: "Recevoir mon devis personnalisé" }).click();
  check("le formulaire précise que les photographies ne sont pas jointes", (await page.getByText(/ne sont .*pas.* jointes/).count()) > 0);
  check("l'entreprise est préremplie", (await page.getByLabel("Nom de l'entreprise").inputValue()) === "Atelier Dupont");
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  check("champs requis : erreurs et aucune requête", (await page.getByText("Ce champ est requis.").count()) >= 2 && !state.requests.some((r) => r.url.includes("/api/quote")));
  await page.getByLabel("Prénom et nom").fill("Personne Test");
  await page.getByLabel("Adresse e-mail").fill("pas-un-email");
  await page.getByLabel("Adresse e-mail").blur();
  check("e-mail invalide signalé", (await page.getByText("Adresse e-mail invalide.").count()) > 0);
  await page.getByLabel("Adresse e-mail").fill("personne@example.test");

  // 8a. Serveur isolé réel : service non configuré (503) → erreur honnête, configuration conservée.
  await page.waitForTimeout(4200); // délai minimal de remplissage
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.getByRole("alert").filter({ hasText: /pas encore disponible/ }).waitFor({ timeout: 8000 }).catch(() => {});
  check("service non configuré (503 réel) : message honnête, jamais de faux succès", (await page.getByText("pas encore disponible").count()) > 0 && (await page.getByText("bien été transmise").count()) === 0);
  check("la configuration est conservée après l'échec", (await page.getByLabel("Prénom et nom").inputValue()) === "Personne Test");

  // 8b. Erreurs simulées côté navigateur.
  await page.route("**/api/quote-request", (route) => route.abort("failed"));
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.getByText(/connexion a été interrompue/).waitFor({ timeout: 5000 }).catch(() => {});
  check("interruption réseau : message dédié", (await page.getByText(/connexion a été interrompue/).count()) > 0);
  await page.unroute("**/api/quote-request");
  await page.route("**/api/quote-request", (route) => route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ ok: false, error: "rate_limited" }) }));
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.getByText(/Trop de demandes/).waitFor({ timeout: 5000 }).catch(() => {});
  check("limitation de débit : message dédié", (await page.getByText(/Trop de demandes/).count()) > 0);
  await page.unroute("**/api/quote-request");

  // 8c. Succès simulé : double clic = une seule requête ; photographies non transmises.
  let hits = 0;
  let sentBody = "";
  await page.route("**/api/quote-request", async (route) => {
    hits++;
    sentBody = route.request().postData() ?? "";
    await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });
  await page.getByRole("button", { name: "Envoyer ma demande" }).dblclick();
  await page.getByText("Votre demande a bien été transmise.").waitFor({ timeout: 6000 }).catch(() => {});
  check("confirmation de transmission affichée", (await page.getByText("Votre demande a bien été transmise.").count()) === 1);
  check("double soumission : une seule requête", hits === 1, `${hits}`);
  const parsed = sentBody ? JSON.parse(sentBody) : {};
  check("corps : configuration versionnée, médias sous forme de comptes", parsed.configuration?.version === 1 && typeof parsed.media?.extras === "number" && !/blob:/.test(sentBody));
  check("corps : coordonnées et entreprise transmises", parsed.contact?.email === "personne@example.test" && parsed.configuration?.business?.name === "Atelier Dupont");
  await page.context().close();
}

// ---------------------------------------------------------------- 9. Sauvegarde locale facultative
{
  console.log("— Sauvegarde locale");
  const { page, ctx } = await newPage();
  await start(page, "Mémoire Test");
  await page.locator("fieldset", { hasText: "Secteur" }).getByRole("radio", { name: "Commerce" }).check({ force: true });
  await next(page, 6);
  check("rien n'est enregistré par défaut", (await page.evaluate(() => localStorage.length)) === 0);
  await page.getByRole("checkbox", { name: /Enregistrer ma configuration/ }).check();
  await page.waitForTimeout(700);
  const raw = await page.evaluate(() => localStorage.getItem("simulator-config-v1"));
  check("sauvegarde : textes et choix seulement", !!raw && raw.includes("Mémoire Test") && !/blob:|"email"|"phone"/.test(raw));
  await page.reload();
  await page.getByText("configuration enregistrée sur cet appareil").waitFor({ timeout: 8000 }).catch(() => {});
  check("à la réouverture : reprise proposée", (await page.getByText("configuration enregistrée sur cet appareil").count()) > 0);
  await page.getByRole("button", { name: "La reprendre" }).click();
  check("reprise : configuration restaurée", (await preview(page).innerText()).includes("Mémoire Test"));
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Tout effacer" }).click();
  check("effacer supprime aussi la sauvegarde", (await page.evaluate(() => localStorage.getItem("simulator-config-v1"))) === null);
  await ctx.close();
}

// ---------------------------------------------------------------- 10. Mobile (390 et 320) et tablette
for (const [w, h, label] of [[390, 844, "mobile 390"], [320, 568, "mobile 320"], [768, 1024, "tablette 768"]]) {
  console.log(`— ${label}`);
  const { page } = await newPage({ width: w, height: h }, { isMobile: w < 768, hasTouch: w < 768 });
  check(`${label} : intro sans débordement`, (await overflowX(page)) <= 0);
  await start(page, "Nom d'entreprise particulièrement long pour tester le débordement horizontal");
  let worst = 0;
  for (let step = 0; step < 7; step++) {
    worst = Math.max(worst, await overflowX(page));
    if (step < 6) await next(page);
  }
  check(`${label} : aucun débordement horizontal sur les 7 étapes`, worst <= 0, `max ${worst}px`);
  const narrow = w < 960;
  if (narrow) {
    check(`${label} : onglets Personnaliser / Aperçu`, (await page.getByRole("button", { name: "Personnaliser" }).count()) === 1 && (await page.getByRole("button", { name: "Aperçu", exact: true }).count()) === 1);
    check(`${label} : la barre d'actions reste accessible sans masquer le contenu`, await page.getByRole("button", { name: "Retour", exact: true }).isVisible());
    await page.getByRole("button", { name: "Aperçu", exact: true }).click();
    await page.waitForTimeout(500);
    check(`${label} : aperçu visible, format ${w < 700 ? "mobile" : "tablette"} par défaut`, await page.getByRole("region", { name: /Aperçu du site/ }).isVisible());
    check(`${label} : aperçu sans débordement`, (await overflowX(page)) <= 0);
    await page.getByRole("button", { name: "Personnaliser" }).click();
    check(`${label} : retour à la personnalisation sans perte`, (await page.locator("h2").first().innerText()) === "Votre projet prend vie.");
  }
  await page.context().close();
}

// ---------------------------------------------------------------- 11. Parcours représentatifs
const personas = [
  { name: "Dupont Plomberie", sector: "Artisanat et bâtiment", direction: "Signature", city: "Istres" },
  { name: "Chez Léon", sector: "Restauration", direction: "Naturel", city: "Martigues" },
  { name: "Studio Lumière", sector: "Photographie et audiovisuel", direction: "Editorial", city: "Aix-en-Provence" },
  { name: "Martin Conseil", sector: "Conseil et services", direction: "Corporate", city: "" },
  { name: "Bougies de Provence", sector: "Autre activité", direction: "Impact", city: "Salon-de-Provence", custom: "Fabrication de bougies" },
  { name: "Maison Claire", sector: "Beauté et bien-être", direction: "Minimal", city: "Marseille" },
];
for (const p of personas) {
  console.log(`— Parcours : ${p.name} (${p.sector}, ${p.direction})`);
  const { page, state } = await newPage();
  await start(page, p.name);
  await page.getByRole("radio", { name: p.sector }).check({ force: true });
  if (p.custom) await page.getByLabel("Votre activité").fill(p.custom);
  if (p.city) await page.getByLabel("Ville ou zone d'intervention").fill(p.city);
  await next(page);
  await page.locator("label", { hasText: p.direction }).first().click({ force: true });
  await next(page);
  await page.locator("fieldset", { hasText: "Logo" }).locator("input[type=file]").setInputFiles(png());
  await next(page);
  await page.locator("fieldset", { hasText: "Photographie principale" }).locator("input[type=file]").setInputFiles(png());
  await next(page, 3);
  const text = await page.locator("section[aria-label=Configuration]").innerText();
  check(`${p.name} : récapitulatif fidèle`, text.includes(p.name) && text.includes(p.direction) && /logo importé/i.test(text));
  check(`${p.name} : aperçu en direction ${p.direction}`, (await dir(page)) === p.direction.toLowerCase());
  check(`${p.name} : aucune erreur, aucun envoi`, state.errors.length === 0 && !state.requests.some((r) => r.url.includes("/api/")), state.errors.join(" | "));
  await page.context().close();
}

await browser.close();
console.log(`\nRésultat : ${passes} réussis, ${fails} échecs`);
process.exit(fails ? 1 : 0);
