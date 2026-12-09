import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { showcaseProjects, type ShowcaseProject } from "@/data/studio/showcase";
import { isInternalPreview, mediaPaths, selectShowcase } from "@/lib/showcase";
import { pricingTiers, maintenancePlan } from "@/data/pricing";
import { brand } from "@/config/brand";
import { siteConfig } from "@/data/site";

const everything = () => true;
const approved: ShowcaseProject = {
  ...showcaseProjects[0],
  slug: "autorise",
  publication: { approved: true },
  liveUrl: "https://example.test",
};

describe("publication des projets", () => {
  it("aucun projet n'est déclaré autorisé par défaut", () => {
    assert.deepEqual(
      showcaseProjects.map((project) => [project.publication.approved, project.nature]),
      showcaseProjects.map(() => [false, null]),
    );
  });

  it("hors aperçu, seul un projet autorisé est présenté", () => {
    const result = selectShowcase([...showcaseProjects, approved], { preview: false, hasMedia: everything });
    assert.deepEqual(result.map((project) => project.slug), ["autorise"]);
    assert.equal(result[0].liveUrl, "https://example.test");
  });

  it("en aperçu, un projet non autorisé n'a jamais de lien externe", () => {
    const pending = { ...approved, publication: { approved: false } };
    const [result] = selectShowcase([pending], { preview: true, hasMedia: everything });
    assert.equal(result.liveUrl, undefined);
  });

  it("sépare les médias autorisés des médias d'aperçu", () => {
    assert.equal(mediaPaths(approved).desktop, "/projects/autorise/desktop.jpg");
    assert.equal(mediaPaths(showcaseProjects[0]).desktop, `/preview/${showcaseProjects[0].slug}/desktop.jpg`);
  });

  it("écarte un projet dont les fichiers manquent", () => {
    assert.equal(selectShowcase([approved], { preview: false, hasMedia: () => false }).length, 0);
  });

  it("n'active jamais l'aperçu en production Vercel", () => {
    assert.equal(isInternalPreview({ VERCEL_ENV: "production", SHOW_UNAPPROVED_PROJECTS: "true" }), false);
    assert.equal(isInternalPreview({ NODE_ENV: "production" }), false);
    assert.equal(isInternalPreview({ NODE_ENV: "development" }), true);
    assert.equal(isInternalPreview({ NODE_ENV: "development", SHOW_UNAPPROVED_PROJECTS: "false" }), false);
    assert.equal(isInternalPreview({ NODE_ENV: "production", SHOW_UNAPPROVED_PROJECTS: "true" }), true);
  });
});

describe("garde-fous éditoriaux", () => {
  it("les montants existants sont inchangés", () => {
    assert.deepEqual(pricingTiers.map((tier) => tier.fromPrice), [690, 990, 1490]);
    assert.equal(maintenancePlan.fromPrice, 39);
  });

  it("la marque affichée ne reprend ni le nom ni le domaine du concurrent", () => {
    assert.doesNotMatch(JSON.stringify(brand), /webuild/i);
    assert.doesNotMatch(JSON.stringify({ ...siteConfig, legalName: "", founder: "" }), /webuild/i);
  });
});
