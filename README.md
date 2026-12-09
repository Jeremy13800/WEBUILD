# Studio — sites internet sur mesure

Site d'un studio indépendant de conception et de développement de sites
internet. Le nom commercial n'est pas arrêté : le nom affiché est provisoire.

## Stack

Next.js (App Router) · TypeScript strict · CSS Modules, avec Tailwind CSS v4 pour le formulaire.
Animations en CSS et IntersectionObserver, sans bibliothèque d'animation.

## Démarrer

```bash
npm install
npm run dev
```

## Vérifier

```bash
npm run lint
npm run typecheck
npm test          # node:test, sans dépendance (Node 22.18 ou plus récent)
npm run build
```

## Marque et design system « L'assemblage »

| Quoi | Où |
|---|---|
| Nom, promesse, accroche, action principale | `src/config/brand.ts` |
| Navigation | `src/config/navigation.ts` |
| Couleurs, typographie, espacements, mouvement, points de rupture | `src/styles/tokens.css` |
| Boutons, liens, titres, révélations au défilement | `src/styles/system.css` |
| Symbole | `src/components/brand/mark.tsx` (et `app/icon.tsx`) |
| Sections de l'accueil | `src/components/home/` |
| Textes des sections | `src/data/studio/content.ts` |
| Polices (SIL OFL) | `src/fonts/` |

Le vert acide est réservé à l'action et à la clef. Aucune animation ne
conditionne l'accès au contenu.

## Projets présentés et autorisations

`src/data/studio/showcase.ts`. Un projet n'apparaît en public que si
`publication.approved` vaut `true`.

- Médias non autorisés : `public/preview/<slug>/`, **ignorés par Git**.
- Une fois l'accord écrit obtenu : déplacer les trois fichiers dans
  `public/projects/<slug>/`, renseigner `nature` et `publication`.
- Aperçu interne : actif avec `npm run dev` ; sur un build local, ajouter
  `SHOW_UNAPPROVED_PROJECTS=true`. Toujours coupé sur la production Vercel.
- `src/middleware.ts` répond 404 à `/preview/*` (y compris via l'optimiseur
  d'images) hors aperçu interne, même si les fichiers sont présents sur disque.

## Où modifier le contenu business

Tout le contenu commercial est centralisé dans `src/data/` :

- `site.ts` — coordonnées, identité du fondateur (`founder`), raison sociale déclarée.
- `pricing.ts` — offres, tarifs et formule de maintenance (facilement modifiables).
- `projects.ts` — réalisations du portfolio.
- `faq.ts` — questions fréquentes.

Aucune de ces informations ne doit être dupliquée en dur dans les
composants : ils lisent tous ces fichiers.

## Formulaire de contact

Le formulaire (accueil et `/contact`) envoie uniquement via Resend, depuis
`src/app/api/contact/route.ts`. `RESEND_API_KEY` et `CONTACT_TO_EMAIL` sont
obligatoires — copiez `.env.example` en `.env.local` (voir
[resend.com/api-keys](https://resend.com/api-keys)). Sans configuration
valide, aucun envoi n'a lieu et le formulaire affiche une erreur : il n'y a
ni repli `mailto:` ni destinataire par défaut. Les adresses en `webuild.fr`
(domaine appartenant à un tiers) sont refusées, voir
`src/lib/contact-recipient.ts`.

## Pages légales

`/mentions-legales`, `/politique-de-confidentialite` et `/cgv` affichent
tout ce qui est déjà vérifiable (identité, hébergeur réel) ; le reste
(forme juridique, SIRET, adresse du siège, clauses CGV sensibles) est
formulé comme "en cours de finalisation" plutôt qu'inventé ou laissé en
`TODO(client)` brut. Aucune des trois ne doit être considérée définitive
sans relecture par un professionnel du droit — en particulier les CGV
(droit de rétractation, responsabilité, juridiction).

## Indexation par les moteurs de recherche

Bloquée par défaut (`robots.ts`) tant que `NEXT_PUBLIC_SITE_READY` n'est
pas explicitement à `"true"` et que `NEXT_PUBLIC_SITE_URL` n'est pas une URL
`https://` valide (aucune valeur de repli ; sans elle, ni canonical ni
sitemap), dans les variables d'env Vercel — sécurité
volontaire pour ne pas indexer une version encore incomplète. À activer
seulement une fois le domaine définitif branché et les pages légales
complétées.

## À faire avant mise en ligne définitive

Cherchez `TODO(client)` dans le code : nom de domaine définitif (piloté
par `NEXT_PUBLIC_SITE_URL`), email professionnel à confirmer, éventuel
téléphone, réseaux sociaux, forme juridique/SIRET pour les mentions
légales et les CGV, captures d'écran des réalisations.

## Simulateur de site (`/simulateur`)

Outil de projection et de qualification : le visiteur configure son futur site
(7 étapes), voit un aperçu en temps réel, puis demande un devis. Ce n'est ni un
constructeur de sites ni un éditeur : le site final reste conçu sur mesure.

```
src/features/simulator/
  types.ts            modèle (SimulatorConfiguration, versionné), médias locaux
  config/             registres : secteurs, directions, polices, sections, fonctionnalités, étapes
  schemas/            validation stricte (configuration, demande de devis) — client ET serveur
  state/              réducteur + contexte React ; sauvegarde locale facultative
  utils/              couleurs et contraste, thème dérivé, import d'images, e-mail de devis
  preview/            moteur d'aperçu : composants de site réels, CSS isolé (container queries)
  steps/ components/  interface du configurateur (identité du studio)
  server/             protections en mémoire de la route
src/app/simulateur/   page, layout (polices de l'aperçu, chargées sur cette route seulement), loading
src/app/api/quote-request/route.ts   transmission de la demande de devis
```

**Étendre le simulateur** (sans réécrire l'outil) :

| Pour ajouter… | Modifier |
|---|---|
| un secteur | une entrée dans `config/industries.ts` (+ l'identifiant dans `types.ts`) |
| une direction artistique | `config/directions.ts`, un thème dans `utils/theme.ts`, un hero dans `preview/heroes.tsx` (+ styles `[data-dir=…]`) |
| une section / une fonctionnalité | `config/sections.ts` / `config/features.ts`, le composant dans `preview/sections.tsx` |
| un moteur d'estimation tarifaire | un module indépendant lisant `SimulatorConfiguration` ; rien n'est codé en dur aujourd'hui |
| un stockage sécurisé des photographies | une route dédiée + `QuoteRequest.media` ; aujourd'hui seuls des comptes sont transmis |

**Principes** : aucune donnée n'est envoyée avant la demande de devis ; les
photographies restent des Object URLs locales (jamais transmises, 5 Mo / 7
fichiers maximum, JPEG, PNG, WebP vérifiés sur leurs premiers octets) ; la
sauvegarde locale est facultative et ne contient que les textes et choix ;
aucun tarif n'est calculé (« Devis personnalisé selon votre projet »).

**Aperçu** : composants React réels, isolés par CSS Modules et dimensionnés par
des *container queries* (la largeur simulée, pas celle de la fenêtre, décide de
la mise en page). Choisi plutôt qu'une iframe : mises à jour instantanées, défilement
conservé, aucun canal de messages à sécuriser. Le contenu est rendu en `inert`,
sans lien, formulaire ni script actif ; aucun `dangerouslySetInnerHTML`.

**Route `/api/quote-request`** : mêmes garde-fous que `/api/contact` (503 si le
service n'est pas configuré, type et taille du corps, validation stricte, champ
piège, délai minimal) plus une limitation de débit et un dédoublonnage en mémoire
(meilleur effort en serverless). Destinataire : `CONTACT_TO_EMAIL` uniquement.

**Règles de pare-feu Vercel à configurer avant publication** (non modifiées ici) :
1. *Rate limit* sur `POST /api/quote-request` : par exemple 5 requêtes / 10 min / IP
   (comme la règle existante du formulaire de contact).
2. Refuser `POST /api/quote-request` si `Content-Length` > 24 000.
3. Surveiller les 429 et 502 de cette route.

**Tests** : `npm test` (modèle, état, couleurs, médias, devis, route avec `fetch`
simulé) ; navigateur : `node tests/e2e/simulator.e2e.mjs http://localhost:3210`
après `node tests/e2e/isolated-server.mjs` (variables d'envoi vides, aucun e-mail
possible ; Playwright n'est pas une dépendance : voir l'en-tête du script).
