/**
 * Identité de marque — SEUL endroit à modifier quand le nom définitif du
 * studio sera arrêté (nom, promesse, textes de présentation). Le symbole vit
 * dans components/brand/mark.tsx, les couleurs dans styles/tokens.css.
 *
 * Le nom est volontairement provisoire : il ne doit pas être remplacé par un
 * nom non vérifié (recherche d'antériorité et nom de domaine à faire).
 *
 * Les pages juridiques utilisent `siteConfig.legalName` (data/site.ts), qui
 * n'est pas modifié ici : changer l'éditeur déclaré est une décision à part.
 */
export const brand = {
  name: "Nom du studio",
  isProvisionalName: true,
  /** Proposition de valeur, affichée sous le titre principal. */
  promise: "Sites internet sur mesure.",
  headline: ["Le design", "rencontre le code."],
  intro: "Le studio conçoit et développe des sites internet pour les professionnels de tous secteurs.",
  description:
    "Studio de conception et de développement de sites internet sur mesure, pour les professionnels de tous secteurs. Basé à Istres, dans les Bouches-du-Rhône.",
  /** Action principale, identique partout. */
  cta: "Parlons de votre projet",
} as const;
