import {
  CalendarCheck,
  CalendarClock,
  CircleHelp,
  Clock,
  File,
  Files,
  FileText,
  House,
  Images,
  Languages,
  LayoutGrid,
  Mail,
  MapPin,
  MessageCircle,
  MessagesSquare,
  MousePointerClick,
  Newspaper,
  Package,
  Phone,
  Plug,
  Puzzle,
  RefreshCcw,
  Share2,
  ShieldUser,
  ShoppingCart,
  Star,
  Tag,
  Target,
  UserRound,
  Users,
  Video,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { FeatureId, SectionId, SiteType } from "../types";

/**
 * Icônes du configurateur : une seule famille (lucide-react, déjà utilisée par
 * le projet), même trait, même taille. Purement décoratives : chaque choix a
 * toujours un libellé textuel.
 */
export const siteTypeIcons: Record<SiteType, LucideIcon> = {
  monopage: File,
  multipage: Files,
  landing: Target,
  refonte: RefreshCcw,
  specifique: Puzzle,
};

export const sectionIcons: Record<SectionId, LucideIcon> = {
  accueil: House,
  presentation: UserRound,
  services: Wrench,
  realisations: LayoutGrid,
  galerie: Images,
  equipe: Users,
  avis: Star,
  tarifs: Tag,
  faq: CircleHelp,
  actualites: Newspaper,
  contact: Mail,
  infos: Clock,
};

export const featureIcons: Record<FeatureId, LucideIcon> = {
  formulaire: FileText,
  appel: Phone,
  whatsapp: MessageCircle,
  reseaux: Share2,
  carte: MapPin,
  devis: MessagesSquare,
  "rendez-vous": CalendarClock,
  reservation: CalendarCheck,
  cta: MousePointerClick,
  "galerie-photo": Images,
  portfolio: LayoutGrid,
  blog: Newspaper,
  videos: Video,
  "faq-interactive": CircleHelp,
  multilingue: Languages,
  admin: ShieldUser,
  catalogue: Package,
  vente: ShoppingCart,
  "outil-metier": Plug,
  "autre-fonction": Puzzle,
};

