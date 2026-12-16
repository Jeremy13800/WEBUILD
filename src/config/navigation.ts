/**
 * Navigation du site. Les entrées avec `section` désignent un bloc de l'accueil
 * (actif quand il est à l'écran) ; `matches` ajoute les pages qui relèvent aussi
 * de l'entrée. La page Studio n'y figure plus : elle reste dans le pied de page.
 */
export const mainNavigation: ReadonlyArray<{ label: string; href: string; section?: string; matches?: readonly string[] }> = [
  { label: "Réalisations", href: "/#projets", section: "projets", matches: ["/realisations"] },
  { label: "Expertises", href: "/#services", section: "services" },
  { label: "Méthode", href: "/#methode", section: "methode" },
  { label: "Tarifs", href: "/offres" },
  { label: "Simulateur", href: "/simulateur" },
];

/**
 * Pied de page : trois groupes de liens, puis le légal. « Démarrer un projet »
 * ouvre la page du formulaire de contact (toujours accessible, depuis n'importe
 * quelle page).
 */
export const footerNavigation = {
  groups: [
    {
      title: "Le studio",
      links: [
        { label: "Studio", href: "/a-propos" },
        { label: "Méthode", href: "/#methode" },
        { label: "Expertises", href: "/#services" },
      ],
    },
    {
      title: "Projets",
      links: [
        { label: "Réalisations", href: "/realisations" },
        { label: "Tarifs", href: "/offres" },
        { label: "Simulateur", href: "/simulateur" },
      ],
    },
    {
      title: "Contact",
      links: [{ label: "Démarrer un projet", href: "/contact", arrow: true }],
    },
  ],
  legal: {
    title: "Légal",
    links: [
      { label: "Mentions légales", href: "/mentions-legales" },
      { label: "Politique de confidentialité", href: "/politique-de-confidentialite" },
      { label: "CGV", href: "/cgv" },
    ],
  },
} as const;
