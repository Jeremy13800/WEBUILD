import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Dossier de build alternatif pour le serveur de test isolé (tests/e2e).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Le dossier utilisateur (racine du repo git englobant) contient un autre
  // package-lock.json, ce qui fait que Next.js déduit mal la racine du
  // workspace. On la fixe explicitement à ce projet.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
