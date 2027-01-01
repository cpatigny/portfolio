[![Clément Patigny, développeur web indépendant — découvrir le portfolio](.github/media/portfolio.png)](https://clementpatigny.com/)

# Portfolio de Clément Patigny

Je conçois et développe des sites vitrines, des interfaces et des applications web sur mesure. Je travaille à distance, de la première discussion sur votre activité jusqu’à la mise en ligne.

**[Voir le portfolio](https://clementpatigny.com/)** · [Ma méthode](https://clementpatigny.com/#methode) · [Me contacter](https://clementpatigny.com/#contact)

## Deux projets à essayer

| [![Carte de révision Wordcycle](src/assets/social/wordcycle-center.jpg)](https://clementpatigny.com/projets/wordcycle/)                                                 | [![Vue d’ensemble du patrimoine dans Patriviz](src/assets/social/patriviz-center.jpg)](https://clementpatigny.com/projets/patriviz/)      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Wordcycle · Apprendre du vocabulaire**                                                                                                                                | **Patriviz · Suivre son patrimoine**                                                                                                      |
| Reconnaître une expression et la retrouver en parlant demandent deux efforts différents. Retournez une carte, comparez les deux rappels, puis reconstruisez une phrase. | Comment expliquer une variation de patrimoine ? Comparez les comptes à une date précise et distinguez les apports de l’effet des marchés. |
| [Étude de cas](https://clementpatigny.com/projets/wordcycle/) · [Démonstration](https://wordcycle.vercel.app/demo)                                                      | [Étude de cas](https://clementpatigny.com/projets/patriviz/) · [Démonstration](https://patriviz.com/demo)                                 |

Les études de cas proposent des interactions directement dans la page, avec des données fictives locales. Les captures proviennent des démonstrations publiques. Ce dépôt contient le portfolio. Le code des deux applications reste privé.

## Dans les coulisses

- **Mouvement.** Les deux panneaux de l’introduction deviennent les aperçus des projets. À chaque changement de page, la transition annonce la destination, y compris « Mentions légales » et « Confidentialité ».
- **Interaction.** L’exercice de Wordcycle accepte le glisser-déposer ou la sélection mot par mot. Le graphique de Patriviz se parcourt à la souris, au toucher et au clavier.
- **Accessibilité.** Le site respecte la préférence de mouvement réduit. Sans JavaScript, les études de cas conservent des exemples lisibles.

## Architecture

[![CI sur main](https://github.com/cpatigny/portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cpatigny/portfolio/actions/workflows/ci.yml?query=branch%3Amain)

**Astro · TypeScript · Tailwind CSS · Motion · Cloudflare Workers**

Astro produit les pages statiques. React rend les icônes Lucide au build. Les interactions s’exécutent dans le navigateur, sans compte, formulaire ni base de données.

- `src/config/site.ts` centralise notamment l’adresse de contact. Le lien de messagerie et le bouton de copie utilisent `siteConfig.email`.
- `src/lib/wordcycle.ts` et `src/lib/patriviz.ts` fournissent les données des exemples. Après une modification, lancer `npm test` pour contrôler les mots, les échelles et les totaux.
- `astro.config.mjs` définit le domaine canonique. Le sitemap et `robots.txt` sont générés au build. Les trois pages de contenu sont indexables, la page 404 reste en `noindex`.
- `src/assets/social/` contient les aperçus Open Graph et X de 1 200 × 630 px.

Le [brief produit](PRODUCT.md) présente le public et les choix éditoriaux. [DESIGN.md](DESIGN.md) décrit la direction visuelle.

### Repères pour modifier les animations

Les entrées critiques sont en CSS et dans `OpeningPrint.astro` pour démarrer avant le chargement du module Motion. Les transitions natives sont initialisées dans le layout. Les scènes au défilement ont un identifiant `data-motion-scene` et leurs séquences résident dans `src/scripts/motion/`. Pour une cible partagée, préférer un attribut nommé indépendant du style. Une erreur de téléchargement du module conserve le rendu statique et les démos. Tester le démarrage, le raccord et le repos, puis le même parcours en mouvement réduit.

## Ajouter une étude de cas

1. Déclarer le projet dans `src/config/projects.ts` avec sa route, sa capture principale, son texte alternatif et, si disponible, son lien public. L’ordre du catalogue détermine le lien vers l’étude suivante.
2. Créer sa page dans `src/pages/projets/`. `ProjectMasthead` et `ProjectScreenshot` utilisent son identifiant ; `nextStudy` fournit le lien de fin de page. Les démonstrations restent propres à l’étude.
3. Ajouter un `ProjectShowcase` dans la section projets de l’accueil, avec le besoin, la réponse et la composition visuelle du produit. Adapter le titre de la sélection si son nombre change. Le duo de l’introduction est un choix éditorial indépendant.

## Développement local

Utiliser Node.js 24 comme en CI et npm. La version minimale déclarée est 22.23.4.

```sh
npm ci
npm run dev
```

Le serveur local utilise `http://localhost:4321` par défaut. `npm run build` vérifie les types et génère le site statique dans `dist/` ; `npm run preview` sert ce résultat localement.

| Commande               | Utilité                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run typecheck`    | Vérification Astro et TypeScript                                  |
| `npm run lint`         | ESLint                                                            |
| `npm run format:check` | Prettier                                                          |
| `npm test`             | Tests unitaires Vitest                                            |
| `npm run test:e2e`     | Build statique, Chromium, Firefox, WebKit mobile et contrôles axe |
| `npm run build`        | Vérification puis génération statique                             |

Husky contrôle les fichiers préparés avant chaque commit. GitHub Actions vérifie le projet à chaque pull request vers `main` et à chaque push sur cette branche.

Après `npm ci`, installe les navigateurs de test avec `npx playwright install chromium webkit firefox`. Chromium exécute la suite complète. WebKit rejoue le parcours tactile du menu à la comparaison des comptes, puis le retour aux projets. Firefox vérifie la lisibilité et la synchronisation du comparateur. Les trois moteurs testent la carte Wordcycle, l’exercice, le passage à l’étude suivante et le contact. Playwright construit et sert la sortie statique sur le port 4375, même si le serveur de développement tourne déjà. La variable de test `PLAYWRIGHT_TEST_BASE_URL` permet aussi de vérifier une prévisualisation existante.

Miniflare utilise la version corrigée de `ws` (8.23.4) via une substitution ciblée. La retirer dès que Wrangler embarque une version corrigée, après vérification de `npm ls ws`, de `npm audit` et de la simulation de déploiement.

SVGO 4.1.0 utilise ici les versions corrigées de `css-select` et `css-what` via deux substitutions npm limitées à SVGO. À sa prochaine mise à jour, vérifier si ses dépendances officielles permettent de retirer ces substitutions.

### Proposer une modification

Créer une branche depuis `main`, lancer les vérifications adaptées puis ouvrir une pull request. Attendre la réussite du contrôle obligatoire `checks` avant la fusion. Les [consignes du dépôt](AGENTS.md) détaillent les vérifications attendues.

## Déploiement sur Cloudflare Workers

`wrangler.jsonc` configure le Worker `portfolio` pour servir la sortie statique `dist/` et afficher la page `404.html` sur les URL inconnues.

Les branches de prévisualisation utilisent `npx wrangler preview`. Le bloc `previews` vide est requis par Wrangler. Les fichiers statiques et la date de compatibilité restent définis à la racine de la configuration.

En local, `npm run deploy` lance un nouveau build puis publie. Pour vérifier le paquet sans publier, utiliser `npm run build` puis `npm run deploy:check`. Réserver `npm run deploy:built` à un répertoire `dist/` déjà construit et vérifié.

Le contrôle obligatoire `checks` reste actif à chaque exécution. Si seuls `AGENTS.md`, `README.md`, `DESIGN.md` ou `PRODUCT.md` à la racine changent, la CI installe les dépendances et vérifie le formatage. Tout autre changement, y compris un fichier Markdown ailleurs ou une modification du workflow, déclenche la suite complète. En cas de comparaison Git impossible ou vide, la suite complète reste active.

La CI complète se termine par une simulation Wrangler sans publier et ne nécessite aucun secret Cloudflare. Ce filtrage ne modifie pas les déclencheurs de Workers Builds.

Configurer **Workers Builds** sur `main` avec `npm run build` puis `npm run deploy:built`. Cloudflare démarre indépendamment de la CI du push. Pour vérifier les changements avant publication, protéger `main`, exiger une pull request et le contrôle `checks`, et interdire le contournement de la règle. Relancer un build en janvier pour actualiser l’année du pied de page si aucune modification n’est prévue. Voir le [guide Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/).

Après publication, lancer `npm run test:production`. En cas de régression, suspendre les nouvelles publications et sélectionner le dernier déploiement fonctionnel dans **Workers & Pages → portfolio → Deployments → Rollback**. Vérifier les pages et ressources puis corriger ou annuler le changement dans Git avant de reprendre les publications. Voir la [procédure Cloudflare](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/).

### En-têtes et cache

`public/_headers` est copié dans `dist/` puis interprété par Workers Static Assets. Seules les ressources générées et versionnées de `/_astro/` sont immuables pendant un an. Ne pas placer de fichier à nom stable sous ce chemin. Le HTML reste revalidé. HSTS s’applique au domaine courant pendant un jour, sans préchargement ni extension aux sous-domaines. La CSP limite les formulaires, objets, URL de base et intégrations en iframe. Pour restreindre aussi scripts et styles, tester les empreintes des scripts intégrés et les styles animés en prévisualisation avant de durcir cette politique.

### Disponibilité

`npm run test:production` utilise Chromium et ne fait que lire les pages publiques, leurs images de partage, le sitemap, une URL absente et les deux démos. Le workflow **Public availability** lance ces contrôles le lundi à 07 h 23 UTC ou à la demande. Les services tiers ne bloquent pas les tests locaux ni la publication. Un échec est visible dans GitHub Actions et ses notifications. Un statut HTTP correct ne garantit pas le fonctionnement complet d’une démo.

## Configuration initiale et suivi

Le pied de page donne accès aux [mentions légales](https://clementpatigny.com/mentions-legales/) et à la [politique de confidentialité](https://clementpatigny.com/confidentialite/). Ces pages publiques sont en `noindex` et exclues du sitemap. Vérifier leurs informations lors de tout changement de statut, de prestataire, de traitement de données ou de configuration des statistiques.

Le domaine public est `clementpatigny.com`. Lors d’une reprise ou d’un changement de domaine, vérifier le rattachement au Worker, les URL canoniques, la page 404 et les aperçus sociaux. Soumettre le [sitemap](https://clementpatigny.com/sitemap-index.xml) dans Google Search Console. Vérifier périodiquement les textes, les liens des démos et les mentions légales nécessaires à l’activité.

Les skills et les hooks des assistants de développement restent locaux et facultatifs. Le dépôt conserve les consignes dans `AGENTS.md` et les choix de conception dans `PRODUCT.md` et `DESIGN.md`. Aucune skill n’est nécessaire pour construire ou servir le site.

La bannière du README et [l’image de partage GitHub](.github/media/social-preview.png) sont distinctes des aperçus du site. Après une modification de cette image, la téléverser dans **Settings → General → Social preview** du dépôt.

## Droits et ressources graphiques

© Clément Patigny. Le code original, les textes et les créations graphiques du portfolio ne sont pas publiés sous licence libre. Les droits prévus par la loi et les [conditions de GitHub](https://docs.github.com/fr/site-policy/github-terms/github-terms-of-service) restent applicables, notamment la consultation et la création de forks sur GitHub. Pour toute autre réutilisation de ces éléments, [demander une autorisation](https://clementpatigny.com/#contact).

Les éléments tiers conservent leurs licences respectives.

Le site sert localement les polices [Hanken Grotesk](public/licenses/hanken-grotesk.txt), [Instrument Serif](public/licenses/instrument-serif.txt) et [Geist](public/licenses/geist.txt). Les [mentions Lucide et Feather](public/licenses/lucide.txt) couvrent les icônes. Les fichiers de `public/licenses/` sont aussi publiés sous `/licenses/`. Vérifier ces notices lors des mises à jour des ressources.
