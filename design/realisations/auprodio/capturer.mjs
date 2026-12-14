// Captures du vrai site https://www.auprodio.fr/ aux proportions des écrans du décor.
// Usage (racine du projet), Playwright et Edge n'étant pas des dépendances :
//   PLAYWRIGHT_MODULE=file:///.../playwright/index.mjs node design/realisations/auprodio/capturer.mjs [seconde]
// Puis : node design/composer-auprodio.cjs
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const out = new URL("./", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const second = Number(process.argv[2] ?? 8.3); // image de la vidéo d'ouverture
const b = await chromium.launch({ channel: "msedge", args: ["--autoplay-policy=no-user-gesture-required"] });
for (const [name, viewport, extra] of [
  ["ecran-ordinateur", { width: 1440, height: 900 }, { deviceScaleFactor: 2 }],
  ["ecran-telephone", { width: 390, height: 776 }, { deviceScaleFactor: 3, isMobile: true, hasTouch: true }],
]) {
  const p = await (await b.newContext({ viewport, ...extra })).newPage();
  await p.goto("https://www.auprodio.fr/", { waitUntil: "load", timeout: 60000 });
  await p.waitForTimeout(5000);
  await p.evaluate(async (t) => {
    const v = document.querySelector("video");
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
