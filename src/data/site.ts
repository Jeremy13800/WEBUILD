/**
 * Source unique de vérité pour l'identité, les coordonnées et la
 * navigation de WeBuild. Toute donnée affichée sur le site (header, footer,
 * metadata, JSON-LD, formulaires) doit venir d'ici — jamais codée en dur
 * dans un composant.
 *
 * Aucune preuve sociale n'est inventée (pas de faux nombre de clients, pas
 * de faux avis) : voir data/projects.ts pour la seule vraie preuve — le
 * portfolio.
 */

import { brand } from "@/config/brand";
import { resolveSiteUrl } from "@/lib/site-url";

export const siteConfig = {
  // Nom affiché : provisoire, défini dans config/brand.ts.
  name: brand.name,
  // Nom déclaré dans les pages juridiques : volontairement inchangé tant que
  // l'éditeur définitif n'est pas arrêté.
  legalName: "WeBuild",
  tagline: brand.promise,
  positioning: brand.intro,

  // Identité de la personne derrière WeBuild — activité solo (pas d'équipe,
  // jamais de "nous" impliquant plusieurs personnes). Source unique pour
  // /a-propos, about-teaser.tsx et les mentions légales (directeur de
  // publication), plutôt que ce nom en dur à plusieurs endroits.
  founder: {
    name: "Jérémy Cailleux",
    role: "Développeur et fondateur de WeBuild",
    location: "Istres, Bouches-du-Rhône",
  },

  // TODO(client) : nom de domaine définitif. Piloté uniquement par la
  // variable d'env NEXT_PUBLIC_SITE_URL, sans valeur de repli : `null` tant
  // qu'aucune URL fiable n'est configurée (voir lib/site-url.ts).
  url: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),

  description: brand.description,

  email: {
    // TODO(client) : adresse email publique définitive (nouveau nom de
    // domaine). Vide tant qu'aucune adresse professionnelle n'est vérifiée :
    // les liens email du site renvoient alors vers le formulaire (voir
    // components/ui/contact-email-link.tsx). Ne JAMAIS remettre
    // bonjour@webuild.fr — ce domaine appartient à une entreprise tierce.
    // N'est pas le destinataire du formulaire : celui-ci vient uniquement
    // de la variable serveur CONTACT_TO_EMAIL (voir api/contact/route.ts).
    address: "" as string,
  },

  // TODO(client) : numéro de téléphone à renseigner si un contact
  // téléphonique direct doit être proposé sur le site.
  phone: {
    display: "",
    href: "",
  },

  address: {
    city: "Istres",
    region: "Bouches-du-Rhône",
    // TODO(client) : adresse postale complète, si nécessaire pour les
    // mentions légales ou un encart local.
  },

  social: {
    // TODO(client) : liens réels vers les réseaux/profils pros une fois créés.
    linkedin: "",
    instagram: "",
  },

  serviceArea: [
    "Istres",
    "Fos-sur-Mer",
    "Martigues",
    "Salon-de-Provence",
    "Aix-en-Provence",
    "Marseille",
    "Bouches-du-Rhône",
  ],

  metiers: [
    "Plombiers",
    "Électriciens",
    "Chauffagistes",
    "Climaticiens",
    "Couvreurs",
    "Peintres",
    "Menuisiers",
    "Maçons",
    "Paysagistes",
    "Garages",
    "Entreprises du bâtiment",
  ],

  nav: [
    { label: "Réalisations", href: "/realisations" },
    { label: "Offres", href: "/offres" },
    { label: "À propos", href: "/a-propos" },
    { label: "FAQ", href: "/#faq" },
  ],

  ctaPrimary: { label: "Découvrir mes réalisations", href: "/realisations" },
  ctaSecondary: { label: brand.cta, href: "/contact" },

  footerNav: {
    site: [
      { label: "Réalisations", href: "/realisations" },
      { label: "Offres & tarifs", href: "/offres" },
      { label: "À propos", href: "/a-propos" },
      { label: "Contact", href: "/contact" },
    ],
    legal: [
      { label: "Mentions légales", href: "/mentions-legales" },
      { label: "Politique de confidentialité", href: "/politique-de-confidentialite" },
      { label: "CGV", href: "/cgv" },
    ],
  },
} as const;

export type SiteConfig = typeof siteConfig;
