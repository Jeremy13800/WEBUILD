import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { canonicalFor } from "@/lib/seo";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/site";
import { alt as shareAlt, size as shareSize } from "@/app/opengraph-image";
import { showcaseProjects } from "@/data/studio/showcase";
import { PortalHero } from "@/components/pages/portal-hero";
import { PerspectiveShowcase } from "@/components/pages/perspective-showcase";
import { ImmersionShowcase } from "@/components/pages/immersion-showcase";
import { MaterialShowcase } from "@/components/pages/material-showcase";
import { ProjectionBand } from "@/components/pages/projection-band";
import styles from "@/components/pages/work.module.css";

const shareTitle = "Réalisations — Des univers différents. Une même exigence.";
const shareDescription =
  "Découvrez nos projets web, des sites vitrines immersifs aux expériences digitales sur mesure. Chaque réalisation possède sa propre identité.";
// L'image de partage du site, à redéclarer : un bloc propre à la page n'en hérite plus.
const shareImage = { url: "/opengraph-image", alt: shareAlt, ...shareSize, type: "image/png" };

export const metadata: Metadata = {
  alternates: canonicalFor("/realisations"),
  title: "Réalisations",
  description:
    "Les projets sélectionnés du studio : Auprodio, MyPlayerTwo et Myzis & Compagnie, avec leur objectif, leur approche et leur design.",
  // Un bloc déclaré ici remplace celui du layout : il est donc complet. L'image reste celle du site.
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: siteConfig.name,
    title: shareTitle,
    description: shareDescription,
    images: [shareImage],
    ...(siteConfig.url ? { url: `${siteConfig.url}/realisations` } : {}),
  },
  twitter: { card: "summary_large_image", title: shareTitle, description: shareDescription, images: [shareImage] },
};

const natureLabel = { client: "Projet client", concept: "Projet concept", personnel: "Projet personnel", contribution: "Contribution" } as const;

/** La nature d'un projet n'est affichée que si elle est renseignée. */
const natureOf = (slug: string) => showcaseProjects.find((p) => p.slug === slug)?.nature;

export default function RealisationsPage() {
  // Les trois premiers projets ont leur propre mise en scène ; les autres gardent la liste, avec leur numéro.
  const featured = projects[0]?.slug === "auprodio" ? projects[0] : undefined;
  const second = featured && projects[1]?.slug === "myplayertwo" ? projects[1] : undefined;
  const third = second && projects[2]?.slug === "myzis" ? projects[2] : undefined;
  const staged = new Set([featured, second, third]);
  // Sans projet publié, la liste affiche son état d'attente ; tout mis en scène, elle disparaît.
  const hasList = projects.length === 0 || projects.some((project) => !staged.has(project));

  return (
    <>
      {/* Le bouton mène au premier projet, ou à la liste tant qu'aucun n'est publié. */}
      <PortalHero href={`#${projects[0]?.slug ?? "liste-des-projets"}`} />

      {featured && <PerspectiveShowcase href={`/realisations/${featured.slug}`} />}
      {second && <ImmersionShowcase href={`/realisations/${second.slug}`} />}
      {third && <MaterialShowcase href={`/realisations/${third.slug}`} />}

      {hasList && (
      <section
        id="liste-des-projets"
        className="ds-section ds-section--mineral"
        style={{ paddingTop: featured ? "clamp(4rem, 9vw, 9rem)" : "clamp(1.5rem, 4vw, 4rem)" }}
        aria-label="Liste des projets"
      >
        <div className="ds-wrap">
          {projects.length > 0 ? (
            <ol className={styles.list}>
              {projects.map((project, i) => staged.has(project) ? null : (
                <li key={project.slug} id={project.slug} className={styles.work} data-flip={i % 2 === 1 || undefined}>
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
      )}

      <ProjectionBand />
    </>
  );
}
