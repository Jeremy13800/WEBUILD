import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { canonicalFor } from "@/lib/seo";
import { projects } from "@/data/projects";
import { showcaseProjects } from "@/data/studio/showcase";
import { PageHero } from "@/components/pages/page-hero";
import { CtaBand } from "@/components/pages/cta-band";
import styles from "@/components/pages/work.module.css";

export const metadata: Metadata = {
  alternates: canonicalFor("/realisations"),
  title: "Réalisations",
  description:
    "Les projets sélectionnés du studio : Auprodio, MyPlayerTwo et Myzis & Compagnie, avec leur objectif, leur approche et leur design.",
};

const natureLabel = { client: "Projet client", concept: "Projet concept", personnel: "Projet personnel", contribution: "Contribution" } as const;

/** La nature d'un projet n'est affichée que si elle est renseignée. */
const natureOf = (slug: string) => showcaseProjects.find((p) => p.slug === slug)?.nature;

export default function RealisationsPage() {
  return (
    <>
      <PageHero
        kicker="Projets sélectionnés"
        lines={["Des projets,", "un même soin."]}
        intro={<p>Trois projets, trois univers. Chacun avec son objectif, son approche et ses choix de design.</p>}
      />

      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }} aria-label="Liste des projets">
        <div className="ds-wrap">
          {projects.length > 0 ? (
            <ol className={styles.list}>
              {projects.map((project, i) => (
                <li key={project.slug} className={styles.work} data-flip={i % 2 === 1 || undefined}>
                  <Link
                    href={`/realisations/${project.slug}`}
                    className={styles.stage}
                    aria-label={`${project.name} : voir l'étude de projet`}
                    data-reveal="mask"
                    style={{ "--accent": project.palette.accent.color, "--ground": project.palette.fondSombre.color } as React.CSSProperties}
                  >
                    <div className="ds-curtain">
                      {project.screenshots && (
                        <>
                          <span className={styles.desktop}>
                            <Image
                              src={project.screenshots.desktop}
                              alt=""
                              width={project.screenshots.desktopWidth}
                              height={project.screenshots.desktopHeight}
                              sizes="(min-width: 960px) 46vw, 90vw"
                              priority={i === 0}
                            />
                          </span>
                          <span className={styles.phone}>
                            <Image
                              src={project.screenshots.mobile}
                              alt=""
                              width={project.screenshots.mobileWidth}
                              height={project.screenshots.mobileHeight}
                              sizes="(min-width: 960px) 10vw, 24vw"
                            />
                          </span>
                        </>
                      )}
                    </div>
                  </Link>

                  <div className={styles.copy} data-reveal="up" style={{ "--delay": "120ms" } as React.CSSProperties}>
                    <p className={styles.meta}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {[project.metier, project.ville].filter(Boolean).join(" · ")}
                      {natureOf(project.slug) && <b>{natureLabel[natureOf(project.slug)!]}</b>}
                    </p>
                    <h2 className="ds-h3">{project.name}</h2>
                    <p className={styles.summary}>{project.objectif}</p>
                    <Link href={`/realisations/${project.slug}`} className="step-link">
                      Voir l&apos;étude de projet
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            // État public sans projet autorisé : jamais d'écran vide.
            <div className={styles.empty} data-reveal="up">
              <div className={styles.emptyScreens} aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <h2 className="ds-h3">Les premiers projets arrivent ici.</h2>
              <p className="ds-lead ds-muted">Ils seront présentés avec l&apos;accord de leurs propriétaires.</p>
            </div>
          )}
        </div>
      </section>

      <CtaBand title={["Imaginons le site", "de votre activité."]} />
    </>
  );
}
