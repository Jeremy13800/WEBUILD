// Serveur de développement isolé pour les tests de navigateur.
//
// Les variables d'envoi (Resend, destinataire, expéditeur) sont forcées à vide :
// Next.js ne remplace jamais une variable déjà présente dans l'environnement du
// processus, donc le contenu de `.env.local` est ignoré pour ces clés. La route
// /api/contact répond alors 503 « not_configured » et ne peut envoyer aucun
// e-mail, quoi que contienne la configuration locale.
//
// Usage : node tests/e2e/isolated-server.mjs [port]   (3210 par défaut)
// Le dossier de build est séparé (.next-test) pour cohabiter avec `npm run dev`.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const port = process.argv[2] ?? "3210";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, "dev", "-p", port], {
  stdio: "inherit",
  env: {
    ...process.env,
    RESEND_API_KEY: "",
    CONTACT_TO_EMAIL: "",
    CONTACT_FROM_EMAIL: "",
    NEXT_DIST_DIR: ".next-test",
    ISOLATED_TEST_SERVER: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
