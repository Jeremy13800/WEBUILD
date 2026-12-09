import Image from "next/image";
import { brand } from "@/config/brand";
import { KeyLink } from "@/components/ui/key-cta";
import { Heading } from "@/components/home/heading";
import type { VisibleProject } from "@/lib/showcase";
import { cn } from "@/lib/utils";
import styles from "./projects.module.css";

const NATURES = {
  client: "Projet client",
  personnel: "Projet personnel",
  contribution: "Contribution",
  concept: "Concept non commandé",
} as const;

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

export function Projects({ projects }: { projects: VisibleProject[] }) {
  const hasPending = projects.some((project) => !project.publication.approved);

  return (
    <section id="projets" className="ds-section ds-section--mineral" aria-labelledby="projets-titre">
      <div className="ds-wrap">
        <Heading
          id="projets-titre"
          lines={["Chaque métier", "a sa matière."]}
          intro={
            <p>
              Un même soin de conception, une mise en scène différente pour chaque univers.
              {hasPending && (
                <>
                  {" "}
                  <span className="ds-tag">Aperçu interne : nature et autorisation de publication à confirmer</span>
                </>
              )}
            </p>
          }
        />
      </div>

      {projects.length === 0 ? (
        <div className="ds-wrap">
          <div className={styles.empty} data-reveal="up">
            <p className="ds-h3">Les projets seront présentés ici dès que leur publication sera autorisée.</p>
            <KeyLink href="#contact" ink>
              {brand.cta}
            </KeyLink>
          </div>
        </div>
      ) : (
        <div className={styles.list}>
          {projects.map((project) => (
            <Work key={project.slug} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}

function Work({ project }: { project: VisibleProject }) {
  const { layout, media, name, theme } = project;
  const titleId = `projet-${project.slug}`;

  return (
    <article
      className={cn(styles.work, styles[layout])}
      style={{ "--material": theme.material, "--ink": theme.ink, "--soft": theme.soft } as React.CSSProperties}
      aria-labelledby={titleId}
    >
      <div className={styles.text}>
        <h3 id={titleId} className={styles.name} data-reveal="up">
          {name}
        </h3>
        <div data-reveal="up" style={delay(100)}>
          <ul className="ds-facts">
            <li>
              <span>Univers</span>
              {project.universe}
            </li>
            <li>
              <span>Objet</span>
              {project.object}
            </li>
            <li>
              <span>Nature</span>
              {project.publication.approved && project.nature ? NATURES[project.nature] : "À confirmer"}
            </li>
          </ul>
          {project.liveUrl ? (
            <a className="step-link" href={project.liveUrl} target="_blank" rel="noreferrer">
              Voir le site
              <span className="sr-only"> de {name} (nouvel onglet)</span>
            </a>
          ) : (
            !project.publication.approved && (
              <p className={cn("ds-tag", styles.pending)}>Autorisation de publication à confirmer</p>
            )
          )}
        </div>
      </div>

      {/* Grande image d'univers, traitée selon la composition. */}
      <div className={styles.stage} data-reveal="mask">
        <div className={cn(styles.curtain, "ds-curtain")}>
          <div className={styles.scene}>
            <div className={cn(styles.picture, "ds-depth")}>
              <Image src={media.ambient} alt="" fill sizes="(min-width: 960px) 70vw, 100vw" />
            </div>
            {layout === "duo" && (
              <>
                {/* Deux moitiés qui se rejoignent : la même image, découpée. */}
                <div className={cn(styles.half, styles.halfRight)} aria-hidden="true">
                  <Image src={media.ambient} alt="" fill sizes="(min-width: 960px) 70vw, 100vw" />
                </div>
                <span className={styles.key} aria-hidden="true" />
              </>
            )}
            {layout === "stitched" && (
              <svg className={styles.stitch} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M99 0L82 44H99L82 100" />
              </svg>
            )}
          </div>
          {/* La clef reste hors de la scène détourée. */}
          {layout === "panorama" && <span className={styles.key} aria-hidden="true" />}
        </div>
      </div>

      <div className={styles.screens}>
        <div className={styles.desktop} data-reveal="up">
          <Image src={media.desktop} alt={`${name}, site affiché sur ordinateur`} fill sizes="(min-width: 960px) 55vw, 82vw" />
        </div>
        <div className={styles.phone} data-reveal="up" style={delay(180)}>
          <Image src={media.mobile} alt={`${name}, site affiché sur téléphone`} fill sizes="(min-width: 960px) 15vw, 28vw" />
        </div>
      </div>
    </article>
  );
}
