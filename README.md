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
- Le dossier `public/preview` reste servi par toute machine qui le contient :
  ne pas déployer en envoyant les fichiers locaux sans l'exclure.

## Où modifier le contenu business

Tout le contenu commercial est centralisé dans `src/data/` :

- `site.ts` — coordonnées, identité du fondateur (`founder`), raison sociale déclarée.
- `pricing.ts` — offres, tarifs et formule de maintenance (facilement modifiables).
- `projects.ts` — réalisations du portfolio.
- `faq.ts` — questions fréquentes.
- `process.ts` — étapes du processus de travail.
- `benefits.ts` — bénéfices mis en avant sur l'accueil.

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
