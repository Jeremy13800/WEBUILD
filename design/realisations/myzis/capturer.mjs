// Captures du vrai site https://myzis-et-compagnie.vercel.app/ aux proportions des écrans du décor.
// Usage (racine du projet), Playwright et Edge n'étant pas des dépendances :
//   PLAYWRIGHT_MODULE=file:///.../playwright/index.mjs node design/realisations/myzis/capturer.mjs [seconde]
// Puis : node design/composer-myzis.cjs
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const out = new URL("./", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const second = 0; // le site n'a pas de vidéo
const b = await chromium.launch({ channel: "msedge", args: ["--autoplay-policy=no-user-gesture-required"] });
for (const [name, viewport, extra] of [
  ["ecran-ordinateur", { width: 1440, height: 900 }, { deviceScaleFactor: 2 }],
  ["ecran-telephone", { width: 390, height: 798 }, { deviceScaleFactor: 3, isMobile: true, hasTouch: true }],
]) {
  const p = await (await b.newContext({ viewport, locale: "fr-FR", ...extra })).newPage();
  await p.goto("https://myzis-et-compagnie.vercel.app/", { waitUntil: "load", timeout: 60000 });
  await p.waitForTimeout(6000);
  await p.evaluate(async (t) => {
    const v = document.querySelector("video");
    if (!v) return;
    v.pause();
    await new Promise((done) => {
      v.onseeked = done;
      v.currentTime = t;
    });
  }, second);
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}${name}.png` });
  console.log(name, "capturé");
}
await b.close();
