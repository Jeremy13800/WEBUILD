import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { canonicalFor } from "@/lib/seo";
import { projects, conceptDisclaimerPlural } from "@/data/projects";
import { getShowcase } from "@/lib/showcase.server";
import { PageHero } from "@/components/pages/page-hero";
import { CtaBand } from "@/components/pages/cta-band";
import styles from "@/components/pages/work.module.css";

export const metadata: Metadata = {
  alternates: canonicalFor("/realisations"),
  title: "Réalisations",
  description:
    "Les projets du studio : concepts et réalisations de sites internet, avec leur objectif, leur approche et leur démonstration en ligne.",
};

const natureLabel = { client: "Projet client", concept: "Projet concept", personnel: "Projet personnel", contribution: "Contribution" } as const;

export default function RealisationsPage() {
  // Aperçu interne : visible en local uniquement, jamais en public (voir lib/showcase.ts).
  const preview = getShowcase();

  return (
    <>
      <PageHero
        kicker="Réalisations"
        lines={["Des projets,", "un même soin."]}
        intro={
          <>
            <p>Chaque projet indique sa nature : projet client, personnel ou concept. Rien n&apos;est présenté comme ce qu&apos;il n&apos;est pas.</p>
            <p>{conceptDisclaimerPlural}</p>
          </>
        }
      />

      <section className="ds-section ds-section--mineral" style={{ paddingTop: 0 }} aria-label="Liste des projets">
        <div className="ds-wrap">
          {preview.length > 0 && (
            <div className={styles.preview} data-reveal="up">
              <p className="ds-tag">Aperçu interne : ces projets ne sont pas publics tant que leur autorisation n&apos;est pas confirmée.</p>
              <ul>
                {preview.map((p, i) => (
                  <li key={p.slug}>
                    <Image src={p.media.desktop} alt="" width={1080} height={675} sizes="(min-width: 960px) 30vw, 90vw" priority={i === 0} />
                    <p>
                      <strong>{p.name}</strong>
                      <span>
                        {p.universe} · {p.object}
                        {p.nature ? ` · ${natureLabel[p.nature]}` : " · nature à confirmer"}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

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
                      {project.metier} · {project.ville}
                      <b>{natureLabel[project.status as keyof typeof natureLabel] ?? "Projet"}</b>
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
