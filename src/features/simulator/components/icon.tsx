import type { LucideIcon } from "lucide-react";

/** Rendu homogène des icônes (lucide-react) : 1,25 rem, trait 1,75, jamais lu par les lecteurs d'écran. */
export function Icon({ icon: Glyph, size = 20 }: { icon: LucideIcon; size?: number }) {
  return <Glyph size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" />;
}
