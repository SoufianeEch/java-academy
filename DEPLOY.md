# Guide de déploiement public (Gratuit & Sécurisé)

Ce dépôt est configuré pour être hébergé **gratuitement** et **sans risque de sécurité** :
- Le serveur local (`server.js` / `server/java-runner.js`) n'est **jamais** inclus dans `dist/`.
- En production, l'exécution Java passe par **Judge0 CE** (sandbox isolé, fusion multi-fichiers automatique).
- Le Lab SQL (`base-de-donnees.html`) tourne **100 % dans le navigateur** via `vendor/sqljs` (WebAssembly).
- Le Tuteur IA fonctionne en mode **BYOK** (chaque utilisateur peut saisir sa propre clé Groq gratuite) ou via proxy Cloudflare Pages Function.
- Les avis étudiants (`reviews.html`) sont stockés dans **Cloudflare D1** (SQLite gratuit à la périphérie), avec compatibilité **Supabase REST**, **Formspree** ou export local JSON/CSV.

---

## Option 1 : Cloudflare Pages + D1 (Recommandé — 100 % gratuit)

### 1. Préparer le build statique
```bash
npm run build
```
Cela génère un dossier `dist/` propre (avec `_headers`, `_redirects`, `robots.txt` et vérification automatique des liens).

### 2. Créer la base D1 pour les avis (une seule fois)
```bash
npx wrangler login
npx wrangler d1 create academy-reviews
```
Copiez le `database_id` retourné dans `wrangler.toml`, puis appliquez le schéma :
```bash
npx wrangler d1 execute academy-reviews --remote --file=db/schema.sql
```

### 3. Déployer
- **Via Git (automatique)** : connectez le dépôt sur Cloudflare Pages avec :
  - Build command : `npm run build`
  - Build output directory : `dist`
  - Binding D1 : `REVIEWS_DB` → `academy-reviews`
- **Ou via CLI** :
  ```bash
  npx wrangler pages deploy dist
  ```

### 4. Variables d'environnement optionnelles (Cloudflare Dashboard)
- `ADMIN_REVIEW_TOKEN` : jeton secret pour exporter tous les avis via API.
- `REVIEW_IP_SALT` : sel aléatoire pour hacher les adresses IP (anti-spam respectueux de la vie privée).
- `TURNSTILE_SECRET_KEY` : optionnel, pour activer Cloudflare Turnstile anti-bot.
- `GROQ_API_KEY` : optionnel (laissez vide pour le mode BYOK gratuit sans consommer votre quota).

### 5. Exporter les avis pour analyse
```bash
# Format JSON
curl -H "Authorization: Bearer VOTRE_TOKEN" \
  "https://votre-site.pages.dev/api/reviews?format=json" > reviews.json

# Format CSV (Excel / Google Sheets / Python pandas)
curl -H "Authorization: Bearer VOTRE_TOKEN" \
  "https://votre-site.pages.dev/api/reviews?format=csv" > reviews.csv
```

---

## Option 2 : GitHub Pages (100 % statique)

1. Lancez `npm run build` et publiez le contenu de `dist/` sur la branche `gh-pages` (ou via GitHub Actions).
2. Tout fonctionne immédiatement : cours Java + Judge0 CE, cours BDD + SQLite WASM, Tuteur IA en BYOK direct vers Groq.
3. Pour stocker les avis sans backend, configurez `window.ACADEMY_CONFIG` (Supabase REST ou Formspree) avant `js/core/env.js` dans `reviews.html`.

---

## Option 3 : Backend Java 21 + Avis gratuit sur Render (Sans carte bancaire)

Render offre un **Free Web Service** (512 Mo RAM, HTTPS automatique) qui déploie directement depuis votre dépôt GitHub via le `Dockerfile` et `render.yaml` inclus.

### 1. Déployer sur Render
1. Connectez-vous sur [dashboard.render.com](https://dashboard.render.com) avec GitHub (aucune carte requise).
2. Cliquez sur **New + → Web Service** (ou **Blueprint** pour détecter `render.yaml` automatiquement).
3. Sélectionnez `SoufianeEch/java-academy` (branche `master`), runtime **Docker**, plan **Free**.
4. Variables d'environnement (déjà préconfigurées dans `Dockerfile` / `render.yaml`) :
   - `HOST=0.0.0.0`
   - `CORS_ORIGINS=https://soufianeech.github.io`
5. Cliquez sur **Deploy Web Service**.

### 2. Connecter votre site GitHub Pages au backend Render
1. Une fois le déploiement **Live**, copiez l'URL Render :
   `https://java-academy-api.onrender.com` (ou l'URL générée).
2. Dans `js/core/env.js`, renseignez :
   ```js
   apiBase: 'https://java-academy-api.onrender.com',
   ```
3. Commitez et poussez sur `master` — votre site GitHub Pages utilisera automatiquement :
   - Compilation & exécution Java **multi-fichiers** native (JDK 21)
   - Enregistrement des avis sur `/api/reviews`
   - Repli automatique sur Judge0 CE si l'instance Render est en veille.

