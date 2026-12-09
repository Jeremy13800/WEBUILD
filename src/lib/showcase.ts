import type { ShowcaseProject } from "@/data/studio/showcase";

/**
 * Visibilité des projets — fonctions pures, testées dans tests/showcase.test.ts.
 */
type Env = { NODE_ENV?: string; VERCEL_ENV?: string; SHOW_UNAPPROVED_PROJECTS?: string };

/**
 * L'aperçu interne (projets non autorisés visibles) est :
 * - toujours coupé sur la production Vercel, quoi que disent les variables ;
 * - actif en développement local, sauf SHOW_UNAPPROVED_PROJECTS="false" ;
 * - ailleurs, actif seulement avec SHOW_UNAPPROVED_PROJECTS="true".
 */
export function isInternalPreview(env: Env = process.env as Env): boolean {
  if (env.VERCEL_ENV === "production") return false;
  if (env.SHOW_UNAPPROVED_PROJECTS === "true") return true;
  if (env.SHOW_UNAPPROVED_PROJECTS === "false") return false;
  return env.NODE_ENV === "development";
}

export function mediaPaths(project: Pick<ShowcaseProject, "slug" | "publication">) {
  const base = `/${project.publication.approved ? "projects" : "preview"}/${project.slug}`;
  return { desktop: `${base}/desktop.jpg`, mobile: `${base}/mobile.jpg`, ambient: `${base}/ambient.jpg` };
}

export type VisibleProject = ShowcaseProject & { media: ReturnType<typeof mediaPaths> };

/**
 * Projets affichables : autorisés (ou aperçu interne) ET dont les trois
 * fichiers existent. Un lien externe n'est conservé que pour un projet autorisé.
 */
export function selectShowcase(
  projects: readonly ShowcaseProject[],
  options: { preview: boolean; hasMedia: (publicPath: string) => boolean },
): VisibleProject[] {
  return projects
    .filter((project) => project.publication.approved || options.preview)
    .map((project) => ({
      ...project,
      liveUrl: project.publication.approved ? project.liveUrl : undefined,
      media: mediaPaths(project),
    }))
    .filter((project) => Object.values(project.media).every(options.hasMedia));
}
