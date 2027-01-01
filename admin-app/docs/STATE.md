# STATE — handoff file

**Branch:** feat/design-system-admin-app

## Done
- Next.js 16 (Cache Components) + shadcn (base-nova, official CLI), Learn Academy tokens, light/dark.
- Auth: httpOnly cookie session, `/api/proxy` limited to admin/*, target allow-list from `ADMIN_TARGETS`.
- 10 screens, all verified in a real browser against a sandbox API: overview (alerts, latest reviews, admin activity), monitoring,
  users (+ blocked list), reviews, usage (feature telemetry + AI usage), controls (power, services, flags, limits, banner,
  appearance, catalog), alerts (config + webhook test), AI assistant (SSE, confirmable actions), system (backup, maintenance, restart), audit.
- UX foundations: container-query layouts, snapping sidebar, shared SWR cache + warm-up, command palette, DataTable, detail drawers, CSV export.
- Roles: moderator sees 6 of 10 screens; the API enforces the rest.

## Verified how
- Sandbox API (copy of the repo without secrets) seeded with reviews, pageviews and telemetry; `GROQ_BASE_URL` pointed at a local mock
  (`/tmp/.../mockgroq.mjs`) to test the assistant. Playwright (playwright-core + ~/.cache/ms-playwright chromium) drove the flows.
- Performance (prod build): screen navigation ~100-150 ms, login to first paint ~625 ms (dev mode: ~1350 ms).

## Not done / ideas
- "Restart server" was not executed in tests (it stops the process). The AI assistant was tested against a mock, not the real Groq API.
- Old admin features intentionally not ported: local Railway CLI actions and the archived-reviews merge (they depend on the old local admin server).
- Possible next: live visitor list, per-user timeline (API `admin/user-activity`), saved filters, bulk actions.

## Known problems
- API default credentials (`admin`/`admin2026`, `moderator`/`mod2026`) when env vars are unset: set real ones in production.
- The server ignores `GROQ_API_KEY` from env in the sandbox run; the assistant's key field (sent per request) is the tested path.
