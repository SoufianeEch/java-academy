# STATE — handoff file

**Branch:** feat/design-system-admin-app

## Done
- Scaffolded Next.js 16 (Cache Components) + shadcn (base-nova, official CLI) with the Learn Academy tokens/fonts.
- Auth: `/api/session` (login/me/logout, httpOnly cookie), `/api/proxy/[...path]` (admin/* only), `proxy.ts` optimistic redirect.
- Screens ported and verified in a real browser against a sandbox API: overview, monitoring (traffic/server/security),
  users, reviews, controls (power/services/flags/limits/banner), audit. Light + dark.
- Architecture: feature registry, shell/kit split, boundary check, feature scaffolder.

## NOT ported yet (old `admin/` still covers these)
- AI assistant (`POST admin/ask`, SSE; needs a Groq key to test), feature-usage stats (`admin/features`, arrays were empty in the
  sandbox so their item shapes are unverified), appearance/catalog/alerts/backup/maintenance/restart controls,
  local Railway CLI actions and archived-reviews merge (`/local-*` endpoints of the old admin server).

## How to run a sandbox API (never use production)
Copy the repo without `.env`, `export-reviews.sh`, `.data` to a temp dir and run
`ADMIN_REVIEW_TOKEN=test PORT=3399 node server.js`; seed with reviews + pageviews; point `.env.local` at it.

## Known problems
- The API ships default credentials (`admin`/`admin2026`, `moderator`/`mod2026`) when env vars are not set (server/admin-store.js). Set
  `ADMIN_USER/ADMIN_PASSWORD/MODERATOR_*` in production.
