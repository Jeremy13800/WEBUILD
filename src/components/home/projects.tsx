import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { getProjectBySlug } from "@/data/projects";
import { ProjectsGallery } from "@/components/home/projects-gallery";
import type { VisibleProject } from "@/lib/showcase";
import styles from "./projects.module.css";

const NATURES = {
  client: "Projet client",
  personnel: "Projet personnel",
  contribution: "Contribution",
  concept: "Concept non commandé",
} as const;

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M3 12h17M13 5l7 7-7 7" />
  </svg>
);

/**
 * Galerie des projets. `projects` ne contient que ce qui peut être montré dans
 * cet environnement (voir lib/showcase.ts) : en public, les seuls autorisés.
 */
export function Projects({ projects }: { projects: VisibleProject[] }) {
  const hasPending = projects.some((project) => !project.publication.approved);

  const intro = (
    <>
      <div className={styles.heading}>
        <p className={styles.kicker}>Projets sélectionnés</p>
        <h2 id="projets-titre" className={styles.title}>
          <span>Chaque projet, </span>
          <span>
            une <em>identité.</em>
          </span>
        </h2>
      </div>
      <div className={styles.intro}>
        <p>Des univers différents, des besoins singuliers, une même exigence : concevoir des sites qui ont du sens.</p>
        {hasPending && <p className="ds-tag">Aperçu interne : nature et autorisation de publication à confirmer</p>}
      </div>
    </>
  );

  return (
    <section id="projets" className={`ds-section ds-section--mineral ${styles.section}`} aria-labelledby="projets-titre">
      <ProjectsGallery
        intro={intro}
        slides={projects.map((project) => ({ id: project.slug, name: project.name, content: <Card project={project} /> }))}
        empty={
          <div className="ds-wrap">
            <div className={styles.empty}>
              <p>Les projets seront présentés ici dès que leur publication sera autorisée.</p>
              <Link href="#contact" className="step-link">
                {brand.cta}
              </Link>
            </div>
          </div>
        }
      />

      <div className={`ds-wrap ${styles.all}`}>
        <Link href="/realisations" className={styles.allLink}>
          Découvrir les projets sélectionnés
          <Arrow />
        </Link>
      </div>
    </section>
  );
}

/** Capture sur ordinateur ou, sous 640 px, capture mobile (lisible sans zoom). */
function Screen({ name, desktop, mobile }: { name: string; desktop: string; mobile: string }) {
  const alt = `${name}, capture du site`;
  const { props } = getImageProps({ src: desktop, alt, fill: true, sizes: "(min-width: 960px) 46vw, 90vw" });
  const { props: phone } = getImageProps({ src: mobile, alt, width: 780, height: 1688, sizes: "90vw" });
  return (
    <picture>
      <source media="(max-width: 639px)" srcSet={phone.srcSet} sizes={phone.sizes} />
      <img {...props} alt={alt} />
    </picture>
  );
}

function Card({ project }: { project: VisibleProject }) {
  const { media, name, slug, publication, nature, liveUrl } = project;
  // Le lien n'existe que si une étude de cas a réellement été rédigée (data/projects.ts).
  const hasCaseStudy = Boolean(getProjectBySlug(slug));

  return (
    <article className={styles.card} aria-label={name}>
      <div className={styles.visual}>
        <div className={styles.backdrop}>
          <Image src={media.ambient} alt="" fill sizes="(min-width: 960px) 78vw, 90vw" />
        </div>
        <div className={styles.screen} style={{ "--focus": project.mobileFocus } as React.CSSProperties}>
          <Screen name={name} desktop={media.desktop} mobile={media.mobile} />
        </div>
      </div>

      <div className={styles.text}>
        <h3 className={styles.name}>
          {name}
        </h3>
        <p className={styles.sector}>
          {project.universe} · {project.object}
        </p>
        {(nature || !publication.approved) && <p className={styles.nature}>{nature ? NATURES[nature] : "Nature à confirmer"}</p>}
        <p className={styles.summary}>{project.summary}</p>
        <div className={styles.links}>
          {hasCaseStudy ? (
            <Link href={`/realisations/${slug}`} className={styles.caseLink}>
              Voir l&apos;étude de projet<span className="sr-only"> : {name}</span>
              <Arrow />
            </Link>
          ) : (
            <p className={styles.soon}>Étude de cas à venir</p>
          )}
          {liveUrl && (
            <a href={liveUrl} target="_blank" rel="noreferrer" className="step-link">
              Voir le site<span className="sr-only"> de {name} (nouvel onglet)</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
