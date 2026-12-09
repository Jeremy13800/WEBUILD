import type { Project } from "@/types";

/**
 * Portfolio — chaque entrée correspond à un projet réellement conçu.
 *
 * `status` reste "concept" tant qu'un projet n'est pas confirmé comme
 * client payant en ligne (voir brief : ne jamais inventer de résultat
 * commercial). À repasser en "client" au cas par cas une fois confirmé.
 *
 * `palette` reprend fidèlement les tokens CSS réels de chaque projet — elle
 * sert de fallback aux mockups pour un projet qui n'a pas encore de vraie
 * capture d'écran (voir components/mockups). Dès qu'un projet a un
 * `screenshots`, BrowserFrame/PhoneFrame affichent la vraie capture à la
 * place de l'aperçu simulé — la structure de la carte ne change pas.
 *
 * Pour ajouter un projet : ajouter une entrée ici, rien d'autre à toucher.
 *
 * Projets "concept" : textes rédigés sur le concept lui-même, jamais sur
 * l'entreprise (aucun besoin, difficulté ou résultat supposé — aucune
 * d'elles n'a été contactée).
 */

/** Mention affichée sur chaque page projet en status "concept". */
export const conceptDisclaimer =
  "Projet concept indépendant, réalisé à titre de démonstration. Aucune collaboration commerciale avec l'entreprise présentée, qui n'a pas validé les informations et visuels de la maquette.";

/** Variante au pluriel, pour les listes de projets. */
export const conceptDisclaimerPlural =
  "Projets concepts indépendants, réalisés à titre de démonstration. Aucune collaboration commerciale avec les entreprises présentées, qui n'ont pas validé les informations et visuels des maquettes.";

export const projects: Project[] = [
  {
    slug: "le-plombier-istreen",
    name: "Le Plombier Istréen",
    metier: "Plombier",
    ville: "Istres",
    status: "concept",
    summary: "Un concept de site pour un plombier indépendant d'Istres, pensé pour rassurer et faire appeler.",
    objectif:
      "Imaginer pour un plombier indépendant un site clair, rassurant et pensé pour générer des appels — recherche de fuite, dépannage, installation sanitaire.",
    probleme:
      "Pour un plombier indépendant, la recommandation et la fiche Google font souvent l'essentiel. Ce concept explore ce qu'un site dédié peut y ajouter : rassurer un prospect avant qu'il décroche le téléphone.",
    approche:
      "Un site pensé mobile en premier : les services en tête, une zone d'intervention claire, et un accès immédiat au téléphone depuis n'importe quel écran.",
    design:
      "Une palette bleu marine profond et blanc, sobre et professionnelle — l'objectif était d'inspirer la confiance sans détourner l'attention du geste principal : appeler.",
    resultat:
      "Une maquette complète : structure pensée pour le référencement local sur Istres et les communes voisines, données Schema.org d'un artisan local en place.",
    caracteristiques: [
      "Numéro de téléphone accessible en un geste",
      "Zone d'intervention détaillée",
      "Structure pensée pour le référencement local",
      "Mise en page adaptée au mobile",
    ],
    palette: {
      fond: { color: "#f6f8fa", label: "Brume claire" },
      fondSombre: { color: "#0b1b2b", label: "Encre marine" },
      accent: { color: "#0f4c81", label: "Bleu marine" },
    },
    typeStyle: "sans-bold",
    showcaseTitle: "Pensé pour rassurer avant même le premier appel.",
    liveUrl: "https://le-plombier-istreen.vercel.app/",
    screenshots: {
      desktop: "/projects/le-plombier-istreen/desktop.webp",
      mobile: "/projects/le-plombier-istreen/mobile.webp",
      desktopWidth: 1400,
      desktopHeight: 620,
      mobileWidth: 700,
      mobileHeight: 1134,
    },
  },
  {
    slug: "bk-plomberie",
    name: "BK+ Plomberie",
    metier: "Plomberie · Chauffage",
    ville: "Istres",
    status: "concept",
    summary: "Un concept de site orienté devis pour une entreprise de plomberie et chauffage d'Istres.",
    objectif:
      "Imaginer un site orienté devis, capable de présenter plusieurs services — plomberie, chauffage, climatisation, traitement de l'eau — et plusieurs zones d'intervention.",
    probleme:
      "Plusieurs métiers à présenter sur un même site : le défi du concept était d'en montrer toute l'étendue sans perdre le visiteur, et de faire ressortir les avis publics de l'entreprise.",
    approche:
      "Une hiérarchie claire par service, un formulaire de devis structuré, et une mise en avant de la note Google directement dans les sections clés.",
    design:
      "Palette « Bleu Pétrole / Ambre Signal » : un fond neutre et chaleureux, un bleu pétrole profond pour la structure, un ambre réservé exclusivement aux actions — jamais utilisé ailleurs, pour qu'il garde tout son pouvoir de signal.",
    resultat:
      "Une maquette multi-sections avec galerie, formulaire de devis dédié et zones d'intervention détaillées.",
    caracteristiques: [
      "Formulaire de devis détaillé",
      "Mise en avant de la note Google",
      "Galerie de réalisations",
      "Neuf zones d'intervention détaillées",
    ],
    palette: {
      fond: { color: "#f4f5f1", label: "Papier chaud" },
      fondSombre: { color: "#071820", label: "Pétrole profond" },
      accent: { color: "#c1560f", label: "Ambre signal" },
    },
    typeStyle: "serif",
    showcaseTitle: "Pensé pour transmettre une impression de sérieux dès le premier écran.",
    liveUrl: "https://bk-plomberie.vercel.app/",
    screenshots: {
      desktop: "/projects/bk-plomberie/desktop.webp",
      mobile: "/projects/bk-plomberie/mobile.webp",
      desktopWidth: 1400,
      desktopHeight: 716,
      mobileWidth: 700,
      mobileHeight: 1420,
    },
  },
  {
    slug: "daiselec",
    name: "Daiselec",
    metier: "Électricien",
    ville: "Istres",
    status: "concept",
    summary: "Un concept de site pour un électricien d'Istres, construit à partir de ses informations publiques.",
    objectif:
      "Imaginer un site d'électricien orienté installations, mises aux normes et dépannage, en s'appuyant uniquement sur des informations publiques.",
    probleme:
      "Le concept ne s'appuie que sur des informations publiques : le défi était de rester crédible sans jamais présenter une supposition comme un fait.",
    approche:
      "Le concept reprend des informations publiques (services, zone, avis) pour construire un parcours orienté prise de contact. Elles n'ont pas été validées par l'entreprise.",
    design:
      "Une palette neutre et chaleureuse, un accent cuivré qui évoque le métier sans tomber dans le cliché, et un fond sombre réservé aux temps forts de la page.",
    resultat:
      "Une maquette structurée autour des prestations citées dans les avis publics, prête à évoluer si de nouvelles informations sont confirmées.",
    caracteristiques: [
      "Prise de contact accessible dès le premier écran",
      "Structure orientée dépannage et mise aux normes",
      "Note Google mise en avant",
      "Base solide pour un futur enrichissement",
    ],
    palette: {
      fond: { color: "#faf8f4", label: "Sable clair" },
      fondSombre: { color: "#14120f", label: "Noir chaud" },
      accent: { color: "#a9652f", label: "Cuivre" },
    },
    typeStyle: "sans-condensed",
    showcaseTitle: "Pensé pour inspirer confiance, écran après écran.",
    liveUrl: "https://daiselec.vercel.app/",
    screenshots: {
      desktop: "/projects/daiselec/desktop.webp",
      mobile: "/projects/daiselec/mobile.webp",
      desktopWidth: 1400,
      desktopHeight: 751,
      mobileWidth: 700,
      mobileHeight: 1410,
    },
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
