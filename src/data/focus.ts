/**
 * Hero « Le Focus » des études de projet. Seuls les projets listés ici en ont
 * un ; les autres gardent l'ouverture commune. Les décors sont composés par
 * design/composer-focus.cjs. Le lien du site vient de data/projects.ts.
 */
export type FocusScene = { src: string; width: number; height: number };

export type Focus = {
  /** Accroche, en deux parties : la seconde est mise en vert. */
  tagline: [string, string];
  description: string;
  alt: string;
  /** Décor horizontal (ordinateur, tablette) et décor vertical (téléphone). */
  wide: FocusScene;
  narrow: FocusScene;
};

export const focusHeroes: Partial<Record<string, Focus>> = {
  auprodio: {
    tagline: ["L'image au", "premier plan."],
    description:
      "Une expérience digitale immersive, pensée pour transmettre l'univers d'un vidéaste et donner toute leur dimension à ses créations audiovisuelles.",
    alt: "Le site d'Auprodio affiché sur un ordinateur portable et un smartphone, posés sur un socle de pierre devant un grand objectif de caméra.",
    wide: { src: "/images/realisations/auprodio-focus-desktop.webp", width: 2724, height: 1299 },
    narrow: { src: "/images/realisations/auprodio-focus-mobile.webp", width: 1280, height: 1920 },
  },
};
