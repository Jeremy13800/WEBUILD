import type { BusinessProfile, FeatureId, IndustryId, SectionId, ServiceItem } from "../types";

export interface IndustryProfile {
  id: IndustryId;
  label: string;
  /** Contenus de démonstration. `{name}` et `{city}` sont remplacés. */
  headline: string;
  subheadline: string;
  about: string;
  services: readonly ServiceItem[];
  ctaLabel: string;
  /** Libellés propres au secteur pour certaines sections. */
  labels: Partial<Record<SectionId, string>>;
  defaultSections: readonly SectionId[];
  suggestedFeatures: readonly FeatureId[];
  /** Mots utilisés pour les questions d'exemple de la FAQ. */
  noun: string;
}

const base: SectionId[] = ["accueil", "presentation", "services", "contact"];

export const industryRegistry: readonly IndustryProfile[] = [
  {
    id: "artisanat",
    label: "Artisanat et bâtiment",
    headline: "Votre projet, réalisé avec exigence.",
    subheadline: "{name} réalise vos travaux avec soin, du premier échange à la dernière finition{city}.",
    about: "Une entreprise à taille humaine, attachée au travail bien fait. Chaque chantier est préparé avec vous, mené avec rigueur et livré proprement.",
    services: [
      { title: "Travaux neufs", text: "De la conception à la réalisation, un chantier suivi de bout en bout." },
      { title: "Rénovation", text: "Redonner du caractère et du confort à votre habitat." },
      { title: "Dépannage", text: "Une intervention rapide quand un imprévu survient." },
      { title: "Entretien", text: "Un suivi régulier pour préserver vos installations." },
    ],
    ctaLabel: "Demander un devis",
    labels: { realisations: "Nos réalisations" },
    defaultSections: [...base, "realisations", "avis"],
    suggestedFeatures: ["formulaire", "appel", "devis", "carte", "galerie-photo"],
    noun: "chantier",
  },
  {
    id: "commerce",
    label: "Commerce",
    headline: "Des produits choisis, un accueil sincère.",
    subheadline: "Découvrez la sélection de {name}{city}, pensée pour vous plaire au quotidien.",
    about: "Une boutique qui privilégie la qualité et le conseil. Chaque produit est choisi avec attention pour répondre à vos envies.",
    services: [
      { title: "Nouveautés", text: "Les dernières arrivées en boutique." },
      { title: "Sélection de saison", text: "Une offre qui suit le rythme des saisons." },
      { title: "Conseil personnalisé", text: "Un avis sincère pour bien choisir." },
      { title: "Cartes cadeaux", text: "Faire plaisir en toute simplicité." },
    ],
    ctaLabel: "Découvrir la boutique",
    labels: { realisations: "Notre sélection", galerie: "En boutique" },
    defaultSections: [...base, "galerie", "infos"],
    suggestedFeatures: ["formulaire", "carte", "reseaux", "galerie-photo"],
    noun: "commande",
  },
  {
    id: "restauration",
    label: "Restauration",
    headline: "Une table à partager.",
    subheadline: "{name} vous accueille{city} pour une cuisine généreuse, de saison et faite maison.",
    about: "Une cuisine qui laisse la place au produit et au plaisir de se retrouver. Une carte qui évolue au fil des saisons.",
    services: [
      { title: "La carte", text: "Des plats de saison, préparés sur place." },
      { title: "Menus", text: "Des formules pour le midi comme pour le soir." },
      { title: "Privatisation", text: "Un lieu pour vos repas de groupe et événements." },
      { title: "À emporter", text: "Retrouvez votre table à la maison." },
    ],
    ctaLabel: "Réserver une table",
    labels: { realisations: "La carte", galerie: "L'ambiance", services: "Notre cuisine" },
    defaultSections: [...base, "galerie", "infos", "avis"],
    suggestedFeatures: ["reservation", "appel", "carte", "reseaux", "galerie-photo"],
    noun: "réservation",
  },
  {
    id: "immobilier",
    label: "Immobilier",
    headline: "Trouver le lieu qui vous ressemble.",
    subheadline: "{name} vous accompagne dans votre projet immobilier{city}, avec écoute et transparence.",
    about: "Un accompagnement personnalisé, de l'estimation à la signature. Chaque projet est unique et mérite une attention sur mesure.",
    services: [
      { title: "Achat", text: "Identifier les biens qui correspondent à votre projet." },
      { title: "Vente", text: "Valoriser votre bien et le présenter avec justesse." },
      { title: "Estimation", text: "Une analyse claire de la valeur de votre bien." },
      { title: "Gestion locative", text: "Un suivi sérieux de votre patrimoine." },
    ],
    ctaLabel: "Parler de mon projet",
    labels: { realisations: "Nos biens", galerie: "En images" },
    defaultSections: [...base, "realisations", "equipe", "avis"],
    suggestedFeatures: ["formulaire", "appel", "rendez-vous", "carte", "portfolio"],
    noun: "projet",
  },
  {
    id: "beaute",
    label: "Beauté et bien-être",
    headline: "Un moment rien que pour vous.",
    subheadline: "{name} prend soin de vous{city}, dans un cadre apaisant et chaleureux.",
    about: "Un espace pensé pour la détente, où chaque soin est adapté à vos besoins. Prenez le temps de vous retrouver.",
    services: [
      { title: "Soins du visage", text: "Des protocoles adaptés à votre peau." },
      { title: "Soins du corps", text: "Des moments de détente profonde." },
      { title: "Rituels", text: "Des parenthèses pour ralentir et respirer." },
      { title: "Cartes cadeaux", text: "Offrir un instant de bien-être." },
    ],
    ctaLabel: "Prendre rendez-vous",
    labels: { realisations: "L'univers", services: "Nos soins" },
    defaultSections: [...base, "galerie", "tarifs", "infos"],
    suggestedFeatures: ["rendez-vous", "appel", "reseaux", "galerie-photo", "carte"],
    noun: "rendez-vous",
  },
  {
    id: "sport",
    label: "Sport et coaching",
    headline: "Allez plus loin, à votre rythme.",
    subheadline: "{name} vous accompagne{city} avec un suivi personnalisé et exigeant.",
    about: "Un accompagnement qui s'adapte à vos objectifs, à votre niveau et à votre rythme. Progresser, durablement.",
    services: [
      { title: "Coaching individuel", text: "Un programme construit pour vous." },
      { title: "Cours collectifs", text: "L'énergie du groupe pour avancer ensemble." },
      { title: "Préparation physique", text: "Se préparer pour un objectif précis." },
      { title: "Suivi à distance", text: "Rester accompagné où que vous soyez." },
    ],
    ctaLabel: "Réserver une séance",
    labels: { realisations: "Transformations", services: "Programmes" },
    defaultSections: [...base, "tarifs", "equipe", "faq"],
    suggestedFeatures: ["reservation", "rendez-vous", "whatsapp", "reseaux", "videos"],
    noun: "séance",
  },
  {
    id: "photo",
    label: "Photographie et audiovisuel",
    headline: "Des images qui racontent.",
    subheadline: "{name} capture vos moments et vos projets{city} avec sensibilité et exigence.",
    about: "Un regard, une approche, une façon de raconter. Chaque projet démarre par une écoute attentive pour que les images vous ressemblent.",
    services: [
      { title: "Portraits", text: "Des images naturelles qui vous ressemblent." },
      { title: "Événements", text: "Garder la trace des moments qui comptent." },
      { title: "Entreprise", text: "Des visuels professionnels pour votre communication." },
      { title: "Vidéo", text: "Des films courts, soignés et sincères." },
    ],
    ctaLabel: "Discuter de mon projet",
    labels: { realisations: "Portfolio", galerie: "Séries", services: "Prestations" },
    defaultSections: ["accueil", "galerie", "presentation", "services", "contact"],
    suggestedFeatures: ["portfolio", "galerie-photo", "videos", "formulaire", "reseaux"],
    noun: "séance",
  },
  {
    id: "tourisme",
    label: "Tourisme et hébergement",
    headline: "Un séjour comme on les aime.",
    subheadline: "{name} vous accueille{city} pour un séjour au calme, au cœur d'un lieu qui compte.",
    about: "Un lieu pensé pour se poser, respirer et profiter. Chaque détail est choisi pour que votre séjour soit simple et agréable.",
    services: [
      { title: "Hébergements", text: "Des espaces confortables et soignés." },
      { title: "Services", text: "Ce qui rend votre séjour plus simple." },
      { title: "À découvrir", text: "Nos adresses et idées autour du lieu." },
      { title: "Séjours de groupe", text: "Se retrouver en famille ou entre amis." },
    ],
    ctaLabel: "Vérifier les disponibilités",
    labels: { realisations: "Les hébergements", galerie: "Le lieu" },
    defaultSections: [...base, "galerie", "infos", "avis", "faq"],
    suggestedFeatures: ["reservation", "carte", "galerie-photo", "multilingue", "reseaux"],
    noun: "séjour",
  },
  {
    id: "conseil",
    label: "Conseil et services",
    headline: "Une expertise claire, un accompagnement sur mesure.",
    subheadline: "{name} accompagne les organisations{city} avec méthode, écoute et exigence.",
    about: "Une approche structurée et pragmatique, pour transformer vos enjeux en décisions et en résultats concrets.",
    services: [
      { title: "Diagnostic", text: "Comprendre votre situation et vos priorités." },
      { title: "Accompagnement", text: "Un suivi régulier pour avancer avec méthode." },
      { title: "Formation", text: "Transmettre pour rendre autonome." },
      { title: "Missions ponctuelles", text: "Une expertise ciblée, au bon moment." },
    ],
    ctaLabel: "Prendre contact",
    labels: { realisations: "Références", presentation: "Notre approche" },
    defaultSections: [...base, "equipe", "faq", "actualites"],
    suggestedFeatures: ["formulaire", "rendez-vous", "blog", "faq-interactive"],
    noun: "mission",
  },
  {
    id: "sante",
    label: "Santé et professions libérales",
    headline: "Votre santé, avec attention.",
    subheadline: "{name} vous reçoit{city} dans un cadre sérieux, à l'écoute de vos besoins.",
    about: "Une pratique attentive et rigoureuse, au service de chaque personne reçue. Un échange clair et bienveillant.",
    services: [
      { title: "Consultations", text: "Un temps d'écoute et d'examen dédié." },
      { title: "Suivi", text: "Un accompagnement dans la durée." },
      { title: "Prévention", text: "Conseils pour préserver votre santé." },
      { title: "Informations pratiques", text: "Tout savoir avant votre venue." },
    ],
    ctaLabel: "Prendre rendez-vous",
    labels: { presentation: "Le cabinet", services: "Prises en charge" },
    defaultSections: [...base, "equipe", "infos", "faq"],
    suggestedFeatures: ["rendez-vous", "appel", "carte", "faq-interactive"],
    noun: "consultation",
  },
  {
    id: "auto",
    label: "Automobile",
    headline: "Votre véhicule entre de bonnes mains.",
    subheadline: "{name} prend soin de votre véhicule{city}, avec sérieux et transparence.",
    about: "Un atelier où le diagnostic est expliqué et le travail soigné. Une relation claire, du devis à la restitution.",
    services: [
      { title: "Entretien", text: "Révisions et suivi régulier de votre véhicule." },
      { title: "Réparation", text: "Un diagnostic clair avant toute intervention." },
      { title: "Pneumatiques", text: "Montage, équilibrage et conseils." },
      { title: "Véhicules", text: "Une sélection présentée avec transparence." },
    ],
    ctaLabel: "Demander un devis",
    labels: { realisations: "Véhicules", services: "L'atelier" },
    defaultSections: [...base, "realisations", "infos", "avis"],
    suggestedFeatures: ["devis", "rendez-vous", "appel", "carte", "galerie-photo"],
    noun: "intervention",
  },
  {
    id: "associations",
    label: "Associations",
    headline: "Ensemble, on va plus loin.",
    subheadline: "{name} rassemble{city} celles et ceux qui souhaitent s'engager et partager.",
    about: "Une association portée par ses membres et ses valeurs. Découvrez nos actions et rejoignez-nous.",
    services: [
      { title: "Nos actions", text: "Ce que nous menons tout au long de l'année." },
      { title: "Adhérer", text: "Rejoindre la communauté." },
      { title: "Bénévolat", text: "Donner un peu de temps, compter beaucoup." },
      { title: "Événements", text: "Les rendez-vous à ne pas manquer." },
    ],
    ctaLabel: "Nous rejoindre",
    labels: { realisations: "Nos actions", services: "S'engager" },
    defaultSections: [...base, "actualites", "galerie", "equipe"],
    suggestedFeatures: ["formulaire", "blog", "reseaux", "galerie-photo", "carte"],
    noun: "adhésion",
  },
  {
    id: "autre",
    label: "Autre activité",
    headline: "Votre activité, mise en valeur.",
    subheadline: "{name} présente son activité{city} avec clarté et personnalité.",
    about: "Une activité singulière mérite un site qui lui ressemble. Présentez ce qui vous distingue, simplement et avec élégance.",
    services: [
      { title: "Première prestation", text: "Décrivez ici votre offre principale." },
      { title: "Deuxième prestation", text: "Une autre façon de vous solliciter." },
      { title: "Accompagnement", text: "Ce qui vous rend différent." },
      { title: "Sur mesure", text: "Un besoin particulier ? Parlons-en." },
    ],
    ctaLabel: "Nous contacter",
    labels: {},
    defaultSections: base,
    suggestedFeatures: ["formulaire", "appel"],
    noun: "projet",
  },
];

export const industryIds: readonly IndustryId[] = industryRegistry.map((i) => i.id);

export function getIndustry(id: IndustryId): IndustryProfile {
  return industryRegistry.find((i) => i.id === id) ?? industryRegistry[industryRegistry.length - 1];
}

const fill = (template: string, business: Pick<BusinessProfile, "name" | "city">) =>
  template
    .replaceAll("{name}", business.name.trim() || "Votre entreprise")
    .replaceAll("{city}", business.city.trim() ? ` à ${business.city.trim()}` : "");

/** Contenus d'exemple du secteur, personnalisés par le nom et la ville. */
export function exampleContent(business: BusinessProfile) {
  const industry = getIndustry(business.industry);
  return {
    headline: fill(industry.headline, business),
    subheadline: fill(industry.subheadline, business),
    about: fill(industry.about, business),
    services: industry.services.map((s) => ({ title: s.title, text: s.text })),
    ctaLabel: industry.ctaLabel,
  };
}
