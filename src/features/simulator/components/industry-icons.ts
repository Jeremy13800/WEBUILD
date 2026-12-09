import { Briefcase, Camera, Car, Dumbbell, Ellipsis, Hammer, House, Plane, Sparkles, Stethoscope, Store, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { IndustryId } from "../types";

/** Icônes des secteurs (étape 1, chargée d'emblée) : module séparé pour ne pas embarquer les autres icônes. */
export const industryIcons: Record<IndustryId, LucideIcon> = {
  artisanat: Hammer,
  commerce: Store,
  restauration: UtensilsCrossed,
  immobilier: House,
  beaute: Sparkles,
  sport: Dumbbell,
  photo: Camera,
  tourisme: Plane,
  conseil: Briefcase,
  sante: Stethoscope,
  auto: Car,
  associations: Users,
  autre: Ellipsis,
};
