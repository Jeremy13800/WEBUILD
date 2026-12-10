/**
 * Textes de l'accueil et de la page À propos. Aucun délai, tarif, garantie ou référence
 * client n'est ajouté ici : les engagements restent ceux des pages Offres.
 */
/** Section « L'Atelier ». `teaser` figure dans la liste, `text` dans le détail. */
export const expertises = [
  {
    id: "creation",
    title: "Création de sites internet",
    teaser: "Du site vitrine à l'expérience immersive.",
    text: "Du site vitrine essentiel à l'expérience web immersive, nous concevons des sites sur mesure qui reflètent votre identité et répondent à vos objectifs.",
    keywords: ["Sites vitrines", "Sites premium", "Responsive"],
    image: "expertise-01-creation-web",
    alt: "Un ordinateur portable et un téléphone affichant un paysage de montagne, posés sur des blocs de pierre",
  },
  {
    id: "refonte",
    title: "Refonte digitale",
    teaser: "Modernisation, amélioration et repositionnement.",
    text: "Donnez un nouveau souffle à votre présence en ligne avec un site modernisé, plus clair, plus performant et mieux adapté à vos ambitions.",
    keywords: ["Audit", "Modernisation", "Refonte"],
    image: "expertise-02-refonte-digitale",
    alt: "Une ancienne page web jaunie qui devient une interface sombre et contemporaine",
  },
  {
    id: "design",
    title: "Design UX/UI",
    teaser: "Identité visuelle et expérience utilisateur.",
    text: "Nous imaginons des interfaces intuitives et singulières, où chaque détail visuel contribue à une expérience utilisateur cohérente.",
    keywords: ["Direction artistique", "Maquettes", "Expérience utilisateur"],
    image: "expertise-03-design-ux-ui",
    alt: "Les couches d'une interface en verre : couleurs, maquette, grille et composants",
  },
  {
    id: "developpement",
    title: "Développement sur mesure",
    teaser: "Applications web et fonctionnalités métier.",
    text: "Nous développons des solutions web adaptées à vos besoins, des fonctionnalités spécifiques aux applications métier.",
    keywords: ["Applications web", "Fonctionnalités métier", "Développement"],
    image: "expertise-04-developpement",
    alt: "Des fenêtres de code, un tableau de bord et une base de données assemblés en volume",
  },
  {
    id: "performance",
    title: "Performance & SEO",
    teaser: "Rapidité, visibilité et accessibilité.",
    text: "Nous accordons une attention particulière à la rapidité, à l'accessibilité et aux fondations techniques du référencement naturel.",
    keywords: ["Performance", "Référencement technique", "Accessibilité"],
    image: "expertise-05-performance-seo",
    alt: "Un compteur de vitesse et des graphiques lumineux sculptés dans la pierre",
  },
  {
    id: "maintenance",
    title: "Hébergement & maintenance",
    teaser: "Un accompagnement fiable et évolutif.",
    text: "Nous vous accompagnons après la mise en ligne pour assurer le suivi technique et les évolutions de votre site, selon la formule choisie.",
    keywords: ["Hébergement", "Maintenance", "Évolution"],
    image: "expertise-06-maintenance",
    alt: "Des serveurs, un nuage et un engrenage posés sur des blocs de pierre",
  },
] as const;

/**
 * Section « La Construction ». `image` : visuel individuel (petits écrans), aux
 * dimensions d'origine ; sur grand écran, le panorama réunit les quatre.
 */
export const methodSteps = [
  {
    title: "Comprendre",
    text: "Tout commence par un échange. Nous découvrons votre activité, vos besoins et vos objectifs pour poser les bonnes fondations de votre projet.",
    keywords: ["Écoute", "Besoins", "Objectifs"],
    image: { name: "methode-01-comprendre", width: 1536, height: 1024, alt: "Deux blocs de béton posés l'un sur l'autre : les fondations" },
  },
  {
    title: "Concevoir",
    text: "Nous définissons ensemble la direction artistique, la structure et l'expérience utilisateur de votre futur site. Chaque choix répond à un objectif précis.",
    keywords: ["Direction artistique", "Structure", "Maquettes"],
    image: { name: "methode-02-concevoir", width: 1536, height: 1024, alt: "Une rampe et un bloc dressé qui s'assemblent autour d'une jonction lumineuse" },
  },
  {
    title: "Construire",
    text: "Le design prend vie à travers un développement soigné, avec une attention particulière portée aux performances, aux fonctionnalités et à l'expérience utilisateur.",
    keywords: ["Développement", "Intégration", "Optimisation"],
    image: { name: "methode-03-construire", width: 1448, height: 1086, alt: "Une construction de plusieurs blocs imbriqués, traversée par la ligne lumineuse" },
  },
  {
    title: "Déployer",
    text: "Après validation, votre site est mis en ligne. Nous vous accompagnons dans sa prise en main et, selon la formule choisie, dans son évolution.",
    keywords: ["Mise en ligne", "Accompagnement", "Évolution"],
    image: { name: "methode-04-deployer", width: 1448, height: 1086, alt: "L'édifice achevé, ouvert sur un passage éclairé" },
  },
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
