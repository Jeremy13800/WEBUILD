/** Navigation du site : les entrées avec `section` désignent un bloc de l'accueil. */
export const mainNavigation: ReadonlyArray<{ label: string; href: string; section?: string }> = [
  { label: "Projets", href: "/#projets", section: "projets" },
  { label: "Services", href: "/#services", section: "services" },
  { label: "Méthode", href: "/#methode", section: "methode" },
  { label: "Studio", href: "/#studio", section: "studio" },
  { label: "Tarifs", href: "/offres" },
  { label: "Simulateur", href: "/simulateur" },
];

export const footerNavigation = {
  explore: [
    { label: "Projets", href: "/#projets" },
    { label: "Services", href: "/#services" },
    { label: "Méthode", href: "/#methode" },
    { label: "Studio", href: "/#studio" },
    { label: "Tarifs", href: "/offres" },
    { label: "Simulateur", href: "/simulateur" },
    { label: "Réalisations", href: "/realisations" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Mentions légales", href: "/mentions-legales" },
    { label: "Politique de confidentialité", href: "/politique-de-confidentialite" },
    { label: "CGV", href: "/cgv" },
  ],
} as const;
