import { describe, it } from "node:test";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { showcaseProjects, type ShowcaseProject } from "@/data/studio/showcase";
import { isInternalPreview, mediaPaths, selectShowcase } from "@/lib/showcase";
import { pricingTiers, maintenancePlan } from "@/data/pricing";
import { brand } from "@/config/brand";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/site";

const everything = () => true;
const approved: ShowcaseProject = {
  ...showcaseProjects[0],
  slug: "autorise",
  publication: { approved: true },
  liveUrl: "https://example.test",
};

describe("publication des projets", () => {
  it("seuls les trois projets autorisés par le studio sont publiés, avec leur date", () => {
    assert.deepEqual(
      showcaseProjects.filter((project) => project.publication.approved).map((project) => [project.slug, project.publication.approvedOn]),
      [["auprodio", "2026-12-10"], ["myplayertwo", "2026-12-10"], ["myzis", "2026-12-10"]],
    );
    // Aucune nature n'est supposée tant qu'elle n'est pas donnée.
    assert.ok(showcaseProjects.every((project) => project.nature === null));
  });

  it("hors aperçu, seul un projet autorisé est présenté", () => {
    const pending = showcaseProjects.map((project) => ({ ...project, publication: { approved: false } }));
    const result = selectShowcase([...pending, approved], { preview: false, hasMedia: everything });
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
    assert.equal(mediaPaths({ slug: "attente", publication: { approved: false } }).desktop, "/preview/attente/desktop.jpg");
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

describe("galerie de l'accueil", () => {
  it("présente Auprodio, MyPlayerTwo et Myzis, chacun avec une description sans chiffre ni résultat", () => {
    assert.deepEqual(showcaseProjects.map((project) => project.slug), ["auprodio", "myplayertwo", "myzis"]);
    for (const project of showcaseProjects) {
      assert.ok(project.summary.length > 20, project.slug);
      assert.doesNotMatch(project.summary, /\d|%|résultat|témoign|croissance|augment/i, project.slug);
    }
  });

  it("chaque projet sélectionné a son étude, et aucune étude ne porte sur un projet non autorisé", () => {
    const approvedSlugs = showcaseProjects.filter((project) => project.publication.approved).map((project) => project.slug);
    assert.deepEqual(projects.map((project) => project.slug), approvedSlugs);
    for (const project of projects) {
      assert.ok(project.screenshots && existsSync(`public${project.screenshots.desktop}`) && existsSync(`public${project.screenshots.mobile}`), project.slug);
      const text = [project.summary, project.objectif, project.probleme, project.approche, project.design, project.resultat, ...project.caracteristiques].join(" ");
      assert.doesNotMatch(text.replace(/18 ans et plus|Player Two/g, ""), /\d|%|témoignage|croissance|augment|avis clients/i, project.slug);
    }
  });
});
