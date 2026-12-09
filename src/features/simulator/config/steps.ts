export interface StepDef {
  id: string;
  /** Libellé court (barre de progression). */
  short: string;
  /** Nom de l'étape, version compacte mobile : « 02 / 07 — Votre style ». */
  name: string;
  /** Titre principal de l'étape, orienté création. */
  title: string;
  intro: string;
  /** Libellé du bouton qui MÈNE à cette étape (depuis l'étape précédente). */
  cta: string;
}

export const stepRegistry: readonly StepDef[] = [
  {
    id: "activite",
    short: "Activité",
    name: "Votre activité",
    title: "Parlez-nous de votre activité",
    intro: "Votre nom et votre secteur suffisent : l'aperçu s'adapte immédiatement.",
    cta: "Commencer",
  },
  {
    id: "univers",
    short: "Style",
    name: "Votre style",
    title: "Choisissez votre univers",
    intro: "Six directions artistiques, rendues avec vos propres informations.",
    cta: "Choisir mon style",
  },
  {
    id: "identite",
    short: "Identité",
    name: "Votre identité",
    title: "Donnez-lui votre identité",
    intro: "Couleurs, typographies et logo : tout s'applique en direct.",
    cta: "Personnaliser mon identité",
  },
  {
    id: "contenus",
    short: "Contenus",
    name: "Vos contenus",
    title: "Racontez votre histoire",
    intro: "Vos textes et vos images. Un champ vide garde l'exemple de votre secteur.",
    cta: "Ajouter mes contenus",
  },
  {
    id: "structure",
    short: "Structure",
    name: "Votre structure",
    title: "Construisez votre site",
    intro: "Le type de site, ses sections et leur ordre.",
    cta: "Construire mon site",
  },
  {
    id: "fonctions",
    short: "Fonctionnalités",
    name: "Vos fonctionnalités",
    title: "Imaginez ses fonctionnalités",
    intro: "Ce dont votre site aura besoin pour vos visiteurs.",
    cta: "Choisir mes fonctionnalités",
  },
  {
    id: "projet",
    short: "Projet",
    name: "Votre projet",
    title: "Votre projet prend vie.",
    intro: "Vous avez imaginé les premières lignes de votre futur site. Transformons maintenant cette vision en une création sur mesure.",
    cta: "Découvrir mon projet",
  },
];

/** Numéro sur deux chiffres : « 02 ». */
export const stepNumber = (i: number) => String(i + 1).padStart(2, "0");
