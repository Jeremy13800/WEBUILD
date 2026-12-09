// Introduction du simulateur : démonstration animée, responsive, clavier, mouvement réduit.
// Usage : node tests/e2e/simulator-intro.e2e.mjs http://localhost:3210 [dossier-de-captures]
// Cible OBLIGATOIREMENT le serveur isolé (port 3210). PLAYWRIGHT_MODULE peut pointer
// vers une installation temporaire de Playwright.
const base = process.argv[2] ?? "http://localhost:3210";
if (new URL(base).port !== "3210") { console.error("Refus : cibler le serveur isolé (port 3210)."); process.exit(2); }
const out = process.argv[3];
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const b = await chromium.launch({ channel: "msedge" });
let fails = 0; const ok = (c, m) => { console.log((c ? "OK  " : "FAIL") + " " + m); if (!c) fails++; };
const sizes = [[1920,1080],[1440,900],[1280,800],[768,1024],[430,932],[390,844],[375,667],[320,568]];
for (const [w,h] of sizes) {
  const c = await b.newContext({ viewport:{width:w,height:h}, isMobile:w<700, hasTouch:w<700, deviceScaleFactor: w<700?2:1 });
  const p = await c.newPage(); const errs=[]; p.on("pageerror",e=>errs.push(String(e))); p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
  await p.goto(base+"/simulateur"); await p.addStyleTag({content:"nextjs-portal{display:none!important}"}); await p.waitForTimeout(1500);
  const m = await p.evaluate(()=>{ const de=document.documentElement; const cta=[...document.querySelectorAll("button")].find(x=>x.textContent.includes("Créer ma simulation")).getBoundingClientRect();
    const bad=[...document.querySelectorAll("section *")].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0 && (r.right>innerWidth+1||r.left<-1) && !e.closest("[aria-hidden=true]")}).map(e=>e.tagName+"."+String(e.className).slice(0,30)).slice(0,5);
    const fonts=[...document.querySelectorAll("[class*=demo] button, [class*=demo] dt, [class*=demo] dd")].map(e=>parseFloat(getComputedStyle(e).fontSize)); 
    return {sw:de.scrollWidth, cw:de.clientWidth, ctaBottom:cta.bottom, ctaTop:cta.top, bad, minFont:Math.min(...fonts)}});
  ok(m.sw<=m.cw, `${w}: pas de défilement horizontal (${m.sw}/${m.cw})`);
  ok(m.bad.length===0, `${w}: aucun élément hors écran ${m.bad.join(",")}`);
  ok(m.ctaBottom<=h, `${w}: CTA dans le premier écran (bas ${Math.round(m.ctaBottom)} / ${h})`);
  ok(m.minFont>=11.5, `${w}: texte de démo ≥ 11,5px (${m.minFont})`);
  ok(errs.length===0, `${w}: aucune erreur console ${errs[0]??""}`);
  if (out) await p.screenshot({path:`${out}/${w}x${h}.png`}); await c.close();
}
// fonctionnel desktop
const c = await b.newContext({viewport:{width:1440,height:900}}); const p = await c.newPage();
await p.goto(base+"/simulateur"); await p.waitForTimeout(800);
const pressed = ()=>p.evaluate(()=>[...document.querySelectorAll("button[data-demo-pick]")].findIndex(x=>x.getAttribute("aria-pressed")==="true"));
const row = (n)=>p.evaluate((n)=>document.querySelectorAll("[data-demo=panel] dd")[n].textContent,"x".length*1&&n);
ok(await pressed()===0,"démarrage sur l'exemple 1");
await p.waitForTimeout(1500); ok(await pressed()===0,"lecture auto : encore l exemple 1 à ~2,3 s");
await p.waitForTimeout(3800); ok(await pressed()===1,"lecture auto : passage à l'exemple 2");
await p.getByRole("button",{name:"Mettre en pause"}).click(); const nm=await row(1); await p.waitForTimeout(9000);
ok(await pressed()===1 && await row(1)===nm,"pause : plus aucun changement en 9 s");
ok(await p.getByRole("button",{name:"Reprendre la démonstration"}).count()===1,"libellé Reprendre");
await p.getByRole("button",{name:"Reprendre la démonstration"}).click(); await p.waitForTimeout(8500); ok(await pressed()===2,"reprise : avance vers l'exemple 3");
await p.locator("button[data-demo-pick='1']").click(); await p.waitForTimeout(300); ok(await pressed()===0,"sélection manuelle");
await p.waitForTimeout(5000); ok((await row(1)).includes("Atelier Horizon"),"séquence : nom actualisé");
// onglet masqué
await p.evaluate(()=>{Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});document.dispatchEvent(new Event("visibilitychange"))});
const before=await pressed(); await p.waitForTimeout(9000); ok(await pressed()===before,"page masquée : lecture suspendue");
await p.evaluate(()=>{Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});document.dispatchEvent(new Event("visibilitychange"))});
// clavier
await p.reload(); await p.waitForTimeout(800); await p.keyboard.press("Tab"); const order=[]; for(let i=0;i<16;i++){order.push(await p.evaluate(()=>document.activeElement?.textContent?.trim().slice(0,25)));await p.keyboard.press("Tab");}
console.log("tab:",order.join(" | "));
ok(order.some(x=>x&&x.includes("Créer ma simulation")) && order.some(x=>x&&x.includes("Atelier Horizon")) && order.some(x=>x==="Mettre en pause"||x==="Reprendre la démonstration"),"clavier : CTA, exemples, pause atteignables");
ok(await p.evaluate(()=>![...document.querySelectorAll("[inert] *")].some(e=>e===document.activeElement)),"focus jamais dans l'aperçu décoratif");
// transition
await p.getByRole("button",{name:"Créer ma simulation"}).click(); await p.waitForTimeout(700);
ok(await p.getByRole("heading",{name:"Votre studio de création"}).count()===1,"transition vers le configurateur");
ok(await p.getByLabel("Nom de l'entreprise").inputValue()==="","données de démo non transférées (nom vide)");
await c.close();
// reduced motion
const r = await b.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"}); const q = await r.newPage();
await q.goto(base+"/simulateur"); await q.waitForTimeout(600);
ok(await q.getByRole("button",{name:/pause/i}).count()===0,"reduced-motion : pas de lecture auto (pas de bouton pause)");
const pr=()=>q.evaluate(()=>[...document.querySelectorAll("button[data-demo-pick]")].findIndex(x=>x.getAttribute("aria-pressed")==="true"));
await q.waitForTimeout(9000); ok(await pr()===0,"reduced-motion : composition statique");
await q.locator("button[data-demo-pick='3']").click(); await q.waitForTimeout(200);
ok(await pr()===2 && (await q.evaluate(()=>document.querySelectorAll("[data-demo=panel] dd")[1].textContent)).includes("Éclipse"),"reduced-motion : sélection manuelle immédiate et complète");
if (out) await q.screenshot({path:`${out}/reduced.png`});
await b.close(); console.log(fails?`${fails} ÉCHEC(S)`:"TOUT OK"); process.exit(fails?1:0);
