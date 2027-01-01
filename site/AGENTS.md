# AGENTS.md — Learn Academy courses (Astro)

The public course pages, migrated course by course from the old `*.html` pages (plan: `../docs/PLATFORM-AUDIT.md`).
Astro 7 + Sätteri Markdown. Static output, served under `/cours/` (Railway) or `$SITE_BASE` (GitHub Pages).

## Commands
- Dev: `API_TARGET=http://127.0.0.1:3399 npx astro dev --background --port 4390` → http://localhost:4390/cours/
  (`/api` and `/assets` are proxied to the Node server; use the sandbox API, never production). Stop: `npx astro dev stop`.
- Build: `npx astro build` (fails on any content error) · Check: `npm run check`

## Rules
- A course is a folder: `src/content/courses/<course>/course.json` + `<chapter>/<nn>-<slug>.md`. Pages never name a course.
- Content is `.md`, not `.mdx` (LaTeX braces would be read as JS). Blocks: `:::name[Titre]` for prose containers,
  ```` ```name ```` fences for data widgets. The full list is `src/pipeline/blocks.ts`; unknown blocks fail the build.
- New block = one entry in `src/pipeline/blocks.ts` (+ CSS in `src/styles/`, + a pack in `src/packs/` and one line in
  `src/scripts/packs.ts` if it needs client code). Admin-controllable? give it `feature: "<flag id>"`.
- Topic ids are stable (progress and AI deep links depend on them). Bump `rev` + add a `changelog` entry in
  `course.json` when the meaning of a topic changes; the build enforces it. Not for typos.
- Content is grounded: only facts from the current text and the official documents in `../resources/`. List them in
  `sources`. Never invent numbers, dates or results. Exercises come from the TD/slides; their solutions from the
  official corrections (fix obvious typos, say so).
- Design tokens come from `../css/tokens.css`, figure SVG styles from `../css/figures.css` (both shared with the old
  pages). Do not copy them; do not hardcode colors.
- The diagram and math engines are the repo's `js/core/diagram.js` and `js/courses/ro/ro-visuals.js`, run at build time.
  Fix engine bugs there, once, for both sites.
- Students are addressed with « vous ».
