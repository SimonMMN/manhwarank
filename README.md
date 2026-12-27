# ManhwaRank

[Ouvrir ManhwaRank](https://simonmmn.github.io/manhwarank/) · [Galerie publique](https://simonmmn.github.io/manhwarank/#galerie)

Interface française en JavaScript sans dépendance de compilation. Le dossier docs contient le site GitHub Pages. Le Worker api/worker.js sert la galerie, les publications et la recherche de couvertures. Les listes sont conservées dans D1. Les trois exemples utilisent des illustrations originales de démonstration.

## Essayer sur ordinateur

Installe Node.js 24 et ouvre un terminal à la racine du dossier décompressé. Exécute `npm test` puis `npm run dev`. Ouvre http://127.0.0.1:5173/. La base de test locale est local.sqlite. Les couvertures fournies dans le JSON fonctionnent en local. L’analyse HTML des fiches distantes utilise HTMLRewriter sur Cloudflare. La variable d’environnement ADMIN_CODE est facultative en local.

## Déploiement

Le dépôt unique `SimonMMN/manhwarank` alimente les deux hébergements. GitHub Pages publie le répertoire `/docs` de la branche `main`. Cloudflare Workers Builds utilise cette même branche, installe les dépendances puis exécute `npm run deploy` à la racine. Cette commande applique les migrations de `drizzle/` puis publie le Worker et les fichiers statiques. Conserve les migrations appliquées et ajoute un nouveau fichier SQL pour chaque changement de schéma.

- La liaison `DB` dans `wrangler.jsonc` désigne la base D1. Son identifiant ne donne aucun droit d’accès.
- Le Worker dessert le site en accès direct et reçoit les requêtes de GitHub Pages. Si son adresse change, actualise `githubPagesAPI` dans `docs/config.js`. Si l’origine du site change, actualise `FRONTEND_ORIGIN` dans `wrangler.jsonc`.
- Les deux adresses partagent la galerie. Les brouillons restent propres à chaque navigateur et adresse. Pour transférer un brouillon, utilise l’export JSON.
- Le code administrateur de suppression se configure uniquement comme secret de production `ADMIN_CODE` dans Cloudflare. Sans ce secret, seul le code de l’auteur permet la suppression.
- Pour une installation indépendante, crée une nouvelle base D1 et remplace l’identifiant, l’origine et les URL avant le premier déploiement. N’inclus aucun secret dans le dépôt.

## Utilisation

- Dans Créer une tier list → Ajouter, colle une URL ou choisis Fichier JSON → Aide à l’importation. Le format accepté est un tableau comme `[{"url":"https://demonicscans.org/manga/Magic-Emperor","title":"Magic Emperor","cover":""}]`. Les anciens champs details sont ignorés. Les images sont liées par URL HTTPS et restent tributaires de l’hôte. Après quatre échecs consécutifs, le chargement automatique se met en pause. Un nouvel import enrichi complète les images manquantes sans déplacer les titres.
- Déplace une miniature ou clique dessus pour choisir son rang, commenter, renommer, modifier l’image ou retirer le titre. Annuler revient sur les 30 dernières actions de la session. Réinitialiser conserve les commentaires. Seul un brouillon est conservé localement par navigateur.
- Exporte ton brouillon avant de changer de machine ou d’hébergement. Pour récupérer une liste déjà publiée, clique sur Modifier puis Exporter. Restaure le JSON dans une liste vide et publie à nouveau. L’identifiant et le code ne sont pas inclus dans le fichier de sauvegarde.
- Une publication rend les commentaires et les titres non classés visibles. Toute personne ayant accès au site peut consulter ou copier les publications. Le code de l’auteur sert à remplacer ou supprimer sa propre liste. Conserve-le, il n’y a pas de récupération. Une copie reçoit un identifiant distinct. Les modifications simultanées sont détectées.
- Les codes auteur sont salés et dérivés avec PBKDF2. Prévois une limitation des requêtes dans Cloudflare avant une diffusion à grande échelle. Les utilisateurs peuvent proposer des URL d’images externes. Évite les liens privés ou temporaires.

## Documentation officielle

[Base Cloudflare D1](https://developers.cloudflare.com/d1/get-started/) · [Secrets du Worker](https://developers.cloudflare.com/workers/configuration/secrets/) · [GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
