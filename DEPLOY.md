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

## Option 3 : Backend complet gratuit (JDK 21 + Eclipse `jdtls` LSP + Avis) sur Hugging Face Spaces

Hugging Face Spaces offre **2 vCPU et 16 Go de RAM gratuitement, sans carte bancaire**, avec HTTPS et WebSockets (`wss://`).

### 1. Créer un Space Docker sur Hugging Face
1. Rendez-vous sur [huggingface.co/new-space](https://huggingface.co/new-space).
2. Nommez votre Space (ex. `java-academy`), choisissez **Docker** → **Blank**, puis **Public** et **CPU basic (free · 16 GB RAM)**.

### 2. Pousser ce dépôt vers votre Space
```bash
git remote add hf https://huggingface.co/spaces/<VOTRE_PSEUDO>/java-academy
git push hf migrate:main
```
Le `Dockerfile` inclus installe automatiquement **Node.js 22**, **OpenJDK 21** et **Eclipse `jdtls`**, et écoute sur le port `7860` avec CORS autorisé pour `https://soufianeech.github.io`.

### 3. Connecter votre site GitHub Pages au backend Hugging Face
1. Une fois le Space en statut **Running**, copiez son URL directe :
   `https://<VOTRE_PSEUDO>-java-academy.hf.space`
2. Dans `js/core/env.js`, renseignez :
   ```js
   apiBase: 'https://<VOTRE_PSEUDO>-java-academy.hf.space',
   ```
3. Commitez et poussez sur `master` — votre site GitHub Pages bénéficiera automatiquement de :
   - Compilation & exécution Java **multi-fichiers** native (JDK 21)
   - Autocomplétion, survol et diagnostics temps réel **Eclipse `jdtls` LSP** (`wss://.../lsp/java`)
   - Enregistrement des avis sur `/api/reviews`
   - Repli automatique sur Judge0 CE si le Space est en veille (~15 s de réveil).

