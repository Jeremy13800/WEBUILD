/**
 * Textes des sections de l'accueil. Aucun délai, tarif, garantie ou référence
 * client n'est ajouté ici : les engagements restent ceux des pages Offres.
 */
export const services = [
  {
    title: "Création de sites internet",
    text: "Un site conçu pour votre activité, de la structure à la mise en ligne.",
    points: ["Structure", "Contenus", "Mise en ligne"],
  },
  {
    title: "Refonte de sites internet",
    text: "Repartir de l'existant : clarifier le propos, moderniser l'interface, garder ce qui fonctionne.",
    points: ["État des lieux", "Nouvelle interface", "Reprise des contenus"],
  },
  {
    title: "Design UX/UI",
    text: "Parcours, hiérarchie, interface et direction visuelle, pensés avant d'écrire le code.",
    points: ["Parcours", "Maquettes", "Direction visuelle"],
  },
  {
    title: "Développement web",
    text: "Une intégration soignée du design, adaptée aux ordinateurs, tablettes et téléphones.",
    points: ["Intégration", "Responsive", "Formulaires"],
  },
  {
    title: "Optimisation technique",
    text: "De l'attention portée aux temps de chargement, au référencement technique et à l'accessibilité.",
    points: ["Performance", "Référencement", "Accessibilité"],
  },
  {
    title: "Hébergement et maintenance",
    text: "Un accompagnement après la mise en ligne, selon la formule présentée sur la page Offres.",
    points: ["Hébergement", "Mises à jour", "Suivi technique"],
  },
] as const;

export const methodSteps = [
  { title: "Découverte", text: "Un échange sur votre activité, vos clients et vos objectifs. Pas de jargon." },
  { title: "Conception", text: "Structure, contenus et direction visuelle prennent forme." },
  { title: "Développement", text: "Le design devient un site, adapté à chaque écran." },
  { title: "Validation", text: "Vous découvrez le site avant sa mise en ligne et demandez des ajustements." },
  { title: "Mise en ligne", text: "Publication, nom de domaine et bases du référencement. Rien sans votre accord." },
  { title: "Accompagnement", text: "Mises à jour et évolutions, selon la formule retenue." },
] as const;

export const sectors = [
  { name: "Artisans", need: "Montrer le travail, faciliter la prise de contact." },
  { name: "Commerçants", need: "Donner envie de venir, informer vite." },
  { name: "Indépendants", need: "Dire clairement ce que vous faites." },
  { name: "Professions libérales", need: "Inspirer confiance, orienter chaque visiteur." },
  { name: "TPE et PME", need: "Structurer l'offre et les contacts." },
  { name: "Entrepreneurs", need: "Présenter une activité avec netteté." },
  { name: "Créateurs", need: "Laisser toute la place aux créations." },
  { name: "Porteurs de projet", need: "Poser une première présence solide." },
] as const;
