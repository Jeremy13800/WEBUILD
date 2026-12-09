import { existsSync } from "node:fs";
import path from "node:path";
import { showcaseProjects } from "@/data/studio/showcase";
import { isInternalPreview, selectShowcase } from "@/lib/showcase";

/** À appeler depuis un composant serveur uniquement (accès au disque). */
export function getShowcase() {
  return selectShowcase(showcaseProjects, {
    preview: isInternalPreview(),
    hasMedia: (publicPath) => existsSync(path.join(process.cwd(), "public", publicPath)),
  });
}
