import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { projects, getProjectBySlug } from "@/data/projects";
import { siteConfig } from "@/data/site";
import { canonicalFor } from "@/lib/seo";
import { PageHero } from "@/components/pages/page-hero";
import { CtaBand } from "@/components/pages/cta-band";
import { FocusHero } from "@/components/pages/focus-hero";
import { focusHeroes } from "@/data/focus";
import type { Project } from "@/types";
import styles from "@/components/pages/case.module.css";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return {};

  return {
    title: `${project.name} — ${project.metier}`,
    description: project.summary,
    alternates: canonicalFor(`/realisations/${project.slug}`),
  };
}

/** Étude de projet : le site d'abord, les explications ensuite. Tout vient des données du projet. */
function CaseStudy({ project, next }: { project: Project; next: Project }) {
  const story = [
    { label: "Le contexte", text: project.probleme },
    { label: "L'approche", text: project.approche },
    { label: "Le design", text: project.design },
  ];
  const swatches = [project.palette.fond, project.palette.fondSombre, project.palette.accent];
  const shots = project.screenshots;
  const focus = focusHeroes[project.slug];

  return (
    <>
      {focus ? (
        <FocusHero focus={focus} number={projects.indexOf(project) + 1} name={project.name} liveUrl={project.liveUrl} />
      ) : (
      <PageHero
        kicker={[project.metier, project.ville].filter(Boolean).join(" · ")}
        lines={[project.name]}
        intro={<p>{project.summary}</p>}
      >
        <div className={styles.actions}>
          <Link href="/realisations" className="step-link">
            <span aria-hidden="true">←</span> Les projets sélectionnés
          </Link>
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="step-link">
              Voir le site en ligne <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </PageHero>
      )}

      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }} aria-label="Le site">
        <div className="ds-wrap">
          {project.showcaseTitle && (
            <p className={`ds-h3 ${styles.showcaseTitle}`} data-reveal="up">
              {project.showcaseTitle}
            </p>
          )}
          {shots && (
            <div
              className={styles.stage}
              data-reveal="mask"
              style={{ "--accent": project.palette.accent.color, "--ground": project.palette.fondSombre.color } as React.CSSProperties}
            >
              <div className="ds-curtain">
                <div className={styles.screens}>
                  <span className={styles.desktop}>
                    <Image
                      src={shots.desktop}
                      alt={`${project.name}, site affiché sur ordinateur`}
                      width={shots.desktopWidth}
                      height={shots.desktopHeight}
                      sizes="(min-width: 960px) 80vw, 94vw"
                      // Sous « Le Focus », cette capture n'est plus au premier écran.
                      priority={!focus}
                    />
                  </span>
                  <span className={styles.phone}>
                    <Image
                      src={shots.mobile}
                      alt={`${project.name}, site affiché sur téléphone`}
                      width={shots.mobileWidth}
                      height={shots.mobileHeight}
                      sizes="(min-width: 960px) 14vw, 26vw"
                    />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="ds-section ds-section--white" aria-label="L'étude du projet">
        <div className="ds-wrap">
          <p className={styles.objective} data-reveal="up">{project.objectif}</p>
          <ol className={styles.story}>
            {story.map((row, i) => (
              <li key={row.label} data-reveal="up">
                <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
                <h2 className="ds-h3">{row.label}</h2>
                <p>{row.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ds-section ds-section--graphite" aria-label="Points clés et palette">
        <div className={`ds-wrap ${styles.details}`}>
          <div data-reveal="left">
            <h2 className="ds-h3">Ce qui a été pensé</h2>
            <ul className={styles.features}>
              {project.caracteristiques.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div data-reveal="right">
            <h2 className="ds-h3">La palette</h2>
            <ul className={styles.palette}>
              {swatches.map((s) => (
                <li key={s.label}>
                  <i style={{ background: s.color }} />
                  <span>{s.label}</span>
                  <code>{s.color}</code>
                </li>
              ))}
            </ul>
            <p className={styles.result}>{project.resultat}</p>
          </div>
        </div>
      </section>

      <section className="ds-section ds-section--mineral" style={{ paddingBlock: "clamp(3rem, 6vw, 5rem)" }} aria-label="Projet suivant">
        <div className="ds-wrap">
          <Link href={`/realisations/${next.slug}`} className={styles.next} data-reveal="up">
            <span>Projet suivant</span>
            <strong>{next.name}</strong>
            <i aria-hidden="true" />
          </Link>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const currentIndex = projects.findIndex((p) => p.slug === slug);
  const next = projects[(currentIndex + 1) % projects.length];

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Réalisations", item: `${siteConfig.url}/realisations` },
      { "@type": "ListItem", position: 2, name: project.name, item: `${siteConfig.url}/realisations/${project.slug}` },
    ],
  };

  return (
    <>
      {siteConfig.url && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      )}
      <CaseStudy project={project} next={next} />
    </>
  );
}
