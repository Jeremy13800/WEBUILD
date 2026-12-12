import type { Project } from "@/types";

/**
 * Études de projet de la page Réalisations : les projets sélectionnés sur
 * l'accueil, dont la publication est autorisée (data/studio/showcase.ts).
 *
 * Les textes décrivent ce que contient chaque site, d'après son code : aucun
 * chiffre, résultat commercial ni témoignage. La nature d'un projet (client,
 * personnel…) se renseigne dans showcase.ts, pas ici.
 *
 * `palette` reprend les couleurs réelles de chaque site.
 */
export const projects: Project[] = [
  {
    slug: "auprodio",
    name: "Auprodio",
    metier: "Production audiovisuelle",
    ville: "Istres",
    summary: "Le site d'un vidéaste d'Istres : films de mariage, événements, films de marque et prises de vue au drone.",
    objectif:
      "Présenter l'univers d'un vidéaste et ses prestations — mariages, concerts, films de marque, publicité, drone — et permettre de le contacter pour un projet.",
    probleme:
      "Plusieurs types de tournages à réunir sous une même signature, avec des images qui doivent rester au premier plan.",
    approche:
      "Une page d'accueil qui déroule les prestations, la démarche et les prises de vue aériennes, un portfolio vidéo dédié et une page de contact.",
    design:
      "Un fond presque noir, un ivoire pour le texte et un laiton en accent. De grands titres en capitales laissent l'image occuper l'écran.",
    resultat: "Un site dont le portfolio vidéo se met à jour depuis un espace d'administration protégé.",
    caracteristiques: [
      "Portfolio vidéo dédié",
      "Espace d'administration pour gérer les réalisations",
      "Formulaire de contact",
      "Référencement local sur Istres et sa région",
    ],
    palette: {
      fond: { color: "#f4f1ea", label: "Ivoire" },
      fondSombre: { color: "#080808", label: "Noir profond" },
      accent: { color: "#b08a4e", label: "Laiton" },
    },
    typeStyle: "sans-condensed",
    showcaseTitle: "Créer, capturer, raconter.",
    liveUrl: "https://www.auprodio.fr/",
    screenshots: {
      desktop: "/projects/auprodio/desktop.jpg",
      mobile: "/projects/auprodio/mobile.jpg",
      desktopWidth: 2160,
      desktopHeight: 1350,
      mobileWidth: 780,
      mobileHeight: 1688,
    },
  },
  {
    slug: "myplayertwo",
    name: "MyPlayerTwo",
    metier: "Application de rencontre · 18 ans et plus",
    summary: "La page de lancement d'une application de rencontre autour de la culture geek, avec sa liste d'attente.",
    objectif:
      "Présenter une application de rencontre à venir, réservée aux adultes, et inviter à rejoindre sa liste d'attente.",
    probleme:
      "Expliquer un concept avant que l'application existe, parler à une communauté passionnée et inspirer confiance sur la sécurité et les données.",
    approche:
      "Une page unique qui mène du concept à son fonctionnement, au programme des membres fondateurs, à la communauté, puis à la sécurité et aux questions fréquentes.",
    design:
      "Un bleu nuit presque noir, un corail pour l'action et un violet en accent. Des illustrations et une vidéo d'ouverture installent l'univers.",
    resultat: "Une page de lancement avec inscription par e-mail, confirmation et désinscription.",
    caracteristiques: [
      "Liste d'attente avec confirmation par e-mail",
      "Programme des membres fondateurs",
      "Section sécurité et questions fréquentes",
      "Pages légales et de confidentialité",
    ],
    palette: {
      fond: { color: "#f7f7fb", label: "Blanc froid" },
      fondSombre: { color: "#03050f", label: "Bleu nuit" },
      accent: { color: "#ff6257", label: "Corail" },
    },
    typeStyle: "sans-bold",
    showcaseTitle: "Trouve ton Player Two.",
    screenshots: {
      desktop: "/projects/myplayertwo/desktop.jpg",
      mobile: "/projects/myplayertwo/mobile.jpg",
      desktopWidth: 2160,
      desktopHeight: 1350,
      mobileWidth: 780,
      mobileHeight: 1688,
    },
  },
  {
    slug: "myzis",
    name: "Myzis & Compagnie",
    metier: "Crochet et couture",
    summary: "Le site d'un univers de créations faites main, au crochet et en couture, avec un contact direct avec la créatrice pour passer commande.",
    objectif:
      "Faire découvrir des créations faites main — protège-carnets de santé, protège-livrets de famille, mobiles — et permettre de contacter la créatrice pour passer commande.",
    probleme:
      "Des pièces confectionnées à la main : le site doit donner envie, expliquer comment commander et rendre la prise de contact simple.",
    approche:
      "Un catalogue par catégorie avec une fiche par création, une section sur le savoir-faire, les étapes d'une commande et un formulaire pour contacter la créatrice.",
    design:
      "Des tons ivoire, sauge et terracotta, une typographie à empattements et de grandes photographies : un site doux, à l'image des matières.",
    resultat: "Un catalogue prêt à accueillir de nouvelles créations, avec un contact direct pour passer commande.",
    caracteristiques: [
      "Catalogue par catégorie et fiches création",
      "Contact direct avec la créatrice pour commander",
      "Parcours de commande expliqué",
      "Formulaire de contact",
      "Pensé pour le téléphone",
    ],
    palette: {
      fond: { color: "#fffcf8", label: "Ivoire" },
      fondSombre: { color: "#55644f", label: "Sauge profonde" },
      accent: { color: "#c76c4c", label: "Terracotta" },
    },
    typeStyle: "serif",
    showcaseTitle: "Des créations faites main, pour vos petits trésors.",
    screenshots: {
      desktop: "/projects/myzis/desktop.jpg",
      mobile: "/projects/myzis/mobile.jpg",
      desktopWidth: 2160,
      desktopHeight: 1350,
      mobileWidth: 780,
      mobileHeight: 1688,
    },
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
