import type { Metadata } from "next";
import { siteConfig } from "@/data/site";

/**
 * Canonical propre à chaque page. À déclarer page par page (jamais dans le
 * layout racine, qui le ferait hériter à tout le site). Absent tant que
 * l'URL publique n'est pas configurée.
 */
export function canonicalFor(path: string): Metadata["alternates"] {
  if (!siteConfig.url) return undefined;
  return { canonical: path === "/" ? siteConfig.url : `${siteConfig.url}${path}` };
}
