/**
 * Projets présentés dans la galerie de l'accueil.
 *
 * RÈGLE : un projet n'apparaît en public que si `publication.approved` vaut
 * `true`, après accord écrit de son propriétaire. Tant que c'est `false`, il
 * n'est visible qu'en aperçu local (voir lib/showcase.ts).
 *
 * Médias :
 * - non autorisé → public/preview/<slug>/ (dossier ignoré par Git) ;
 * - autorisé     → public/projects/<slug>/ (déplacer les fichiers).
 * Fichiers attendus : desktop.jpg (2160×1350), mobile.jpg (780×1688),
 * ambient.jpg (2160×1350).
 *
 * Aucune nature (client, personnel, contribution, concept) n'est supposée.
 */
export type ProjectNature = "client" | "personnel" | "contribution" | "concept";

export interface ShowcaseProject {
  slug: string;
  name: string;
  /** Nom court pour le sélecteur. */
  shortName: string;
  universe: string;
  object: string;
  /** Une phrase factuelle, sans résultat ni témoignage. */
  summary: string;
  nature: ProjectNature | null;
  publication: { approved: boolean; approvedOn?: string };
  /** Affiché uniquement si la publication est autorisée. */
  liveUrl?: string;
  /** Cadrage vertical de la capture mobile (0 % : le haut), quand son titre est bas. */
  mobileFocus?: string;
  /** Mise en scène dans la galerie. */
  layout: "panorama" | "stitched" | "duo";
  theme: { material: string; ink: string; soft: string };
  /**
   * Profil d'une coupe (inutilisé depuis le hero « L'assemblage ») : hauteurs des deux paliers et longueur
   * des faces inclinées (reach). La moyenne des paliers reste à 106 pour que le
   * bouton, centré sur la marche, ne bouge pas d'un projet à l'autre.
   */
  profile: { upper: number; lower: number; reach: number };
}

export const showcaseProjects: ShowcaseProject[] = [
  {
    slug: "auprodio",
    name: "Auprodio",
    shortName: "Auprodio",
    universe: "Audiovisuel",
    object: "Site d'un vidéaste",
    summary: "Un site pour présenter les films, les événements et les prises de vue d'un vidéaste.",
    nature: null,
    publication: { approved: true, approvedOn: "2026-12-10" },
    mobileFocus: "45%",
    layout: "panorama",
    theme: { material: "#1d2b35", ink: "#eef3f5", soft: "#c2d0d8" },
    profile: { upper: 10, lower: 202, reach: 124 },
  },
  {
    slug: "myplayertwo",
    name: "MyPlayerTwo",
    shortName: "MyPlayerTwo",
    universe: "Rencontre, 18 ans et plus",
    object: "Page de lancement",
    summary: "La page de lancement d'une application de rencontre autour des passions geek, avec sa liste d'attente.",
    nature: null,
    publication: { approved: true, approvedOn: "2026-12-10" },
    layout: "duo",
    theme: { material: "#1a0f36", ink: "#f2ecfd", soft: "#c9bcec" },
    profile: { upper: 2, lower: 210, reach: 72 },
  },
  {
    slug: "myzis",
    name: "Myzis & Compagnie",
    shortName: "Myzis",
    universe: "Artisanat et création",
    object: "Crochet et couture",
    summary: "Un site pour découvrir des créations faites main, au crochet et en couture, et contacter la créatrice pour passer commande.",
    nature: null,
    publication: { approved: true, approvedOn: "2026-12-10" },
    layout: "stitched",
    theme: { material: "#e3d1bb", ink: "#2c2018", soft: "#4f3d2f" },
    profile: { upper: 6, lower: 206, reach: 96 },
  },
];
