# ManhwaRank

Interface française en JavaScript sans dépendance de compilation. Le dossier docs contient le site GitHub Pages. Le Worker api/worker.js sert la galerie, les publications et la recherche de couvertures. Les listes sont conservées dans D1. Les trois exemples utilisent des illustrations originales de démonstration.

## Essayer sur ordinateur

Installe Node.js 24 et ouvre un terminal à la racine du dossier décompressé. Exécute `npm test` puis `npm run dev`. Ouvre http://127.0.0.1:5173/. La base de test locale est local.sqlite. Les couvertures fournies dans le JSON fonctionnent en local. L’analyse HTML des fiches distantes utilise HTMLRewriter sur Cloudflare. La variable d’environnement ADMIN_CODE est facultative en local.

## Activer le partage entre amis

[![Déployer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/SimonMMN/manhwarank)

1. Ouvre le bouton ci-dessus et connecte-toi à Cloudflare. Le déploiement guidé crée une copie du dépôt. Choisis pour cette copie un nom libre, par exemple `manhwarank-cloud`, et conserve le dépôt original.
2. Accepte la création de la base D1 avec la liaison `DB`. Conserve `https://simonmmn.github.io` dans FRONTEND_ORIGIN. Choisis un code confidentiel pour ADMIN_CODE. Si ce champ n’apparaît pas, ajoute ce secret dans les paramètres du Worker après le déploiement. Sans ce secret, seul l’auteur peut supprimer son classement.
3. Vérifie que la commande de déploiement est `npm run deploy`. Elle applique la migration SQL et déploie l’application. Le bouton doit remplacer l’identifiant fictif de la base dans la copie par celui de ta base Cloudflare.
4. Ouvre l’adresse publique en workers.dev. Le site et l’API fonctionnent sur cette même adresse. Crée un classement de test et vérifie son lien dans une fenêtre privée.
5. Pour utiliser aussi GitHub Pages, ouvre [Settings → Pages](https://github.com/SimonMMN/manhwarank/settings/pages) du dépôt initial. Sélectionne **Deploy from a branch**, puis **main**, **/docs** et **Save**.
6. Dans le dépôt initial, inscris l’adresse HTTPS du Worker sans barre finale dans `githubPagesAPI` dans docs/config.js puis valide la modification. Les deux adresses utilisent alors la même galerie. Les brouillons restent propres à chaque navigateur et adresse. Avant cette étape, la version GitHub Pages permet de préparer et d’exporter un brouillon local.

La copie créée par le bouton et le dépôt initial ont des historiques distincts. Pour les mises à jour, reporte les changements dans la copie utilisée par Cloudflare en conservant ses identifiants de base. Garde ADMIN_CODE dans les secrets Cloudflare uniquement.

### Alternative avec un seul dépôt et le terminal

Clone le projet. Installe Node.js 24 et exécute `npm install` puis `npx wrangler login`. Crée la base avec `npx wrangler d1 create manhwarank`. Remplace l’identifiant fictif dans wrangler.jsonc par le database_id retourné. Lance `npm run deploy` puis `npx wrangler secret put ADMIN_CODE`. Termine par les étapes 4 à 6 ci-dessus.

## Utilisation

- Dans Créer une tier list → Ajouter, colle une URL ou choisis Fichier JSON → Aide à l’importation. Le format accepté est un tableau comme `[{"url":"https://demonicscans.org/manga/Magic-Emperor","title":"Magic Emperor","cover":""}]`. Les anciens champs details sont ignorés. Les images sont liées par URL HTTPS et restent tributaires de l’hôte. Après quatre échecs consécutifs, le chargement automatique se met en pause. Un nouvel import enrichi complète les images manquantes sans déplacer les titres.
- Déplace une miniature ou clique dessus pour choisir son rang, commenter, renommer, modifier l’image ou retirer le titre. Annuler revient sur les 30 dernières actions de la session. Réinitialiser conserve les commentaires. Seul un brouillon est conservé localement par navigateur.
- Exporte ton brouillon avant de changer de machine ou d’hébergement. Pour récupérer une liste déjà publiée, clique sur Modifier puis Exporter. Restaure le JSON dans une liste vide et publie à nouveau. L’identifiant et le code ne sont pas inclus dans le fichier de sauvegarde.
- Une publication rend les commentaires et les titres non classés visibles. Toute personne ayant accès au site peut consulter ou copier les publications. Le code de l’auteur sert à remplacer ou supprimer sa propre liste. Conserve-le, il n’y a pas de récupération. Une copie reçoit un identifiant distinct. Les modifications simultanées sont détectées.
- Les codes auteur sont salés et dérivés avec PBKDF2. Prévois une limitation des requêtes dans Cloudflare avant une diffusion à grande échelle. Les utilisateurs peuvent proposer des URL d’images externes. Évite les liens privés ou temporaires.

## Documentation officielle

[Base Cloudflare D1](https://developers.cloudflare.com/d1/get-started/) · [Secrets du Worker](https://developers.cloudflare.com/workers/configuration/secrets/) · [GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
