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
- UI components: shadcn (`base-nova`, official CLI only: `npx shadcn@latest add <name>`), rendered at build time by
  React (no `client:` directive unless a component truly needs interaction). After adding one, move its utility strings
  to its co-located `ui-*` CSS and run `node scripts/check-classes.mjs`: no raw Tailwind in the markup. shadcn colour and
  radius slots map to `../css/tokens.css` in `src/styles/global.css`; never add a shadcn `:root` palette.
- Numbering is automatic (`src/pipeline/numbering.ts`): topic 2.3 → sections 2.3.1, equations (2.3.1), `Tableau 2.3.1`,
  `Figure 2.3.1`, positional ids (`s2-3-1`, `eq-…`, `tab-…`, `fig-…`). Never hand-write ids or numbers.
- Math: inline `$…$` is capped at 60 characters (the build fails above). A PL or a system goes in a display block with
  `$$` on their own lines, written as `\begin{aligned}` (objective, then `s.c.` and one constraint per line).
- Table caption: a paragraph starting with `: ` right after the table. Tables span the reading column.
- Icons: Remix Icon only, inline SVG at build time: `<Icon name="book-2-line" />` in templates, `iconSvg()` in the
  pipeline (block icons live in the registry, `icon:`). No icon fonts, no emoji or Unicode glyphs as icons.
- Light/dark: follows the device, remembered toggle (`components/ThemeToggle.astro`, `scripts/appearance.ts`), same keys
  and daylight/obsidian pair as the old pages; an admin-enforced palette wins. Element resets live in `@layer base`
  (an unlayered rule once hid the primary button label).
- Interactive shadcn components inside Markdown (e.g. the ```source carousel): the pipeline emits the component's exact
  DOM (`data-slot`s + `ui-*` classes from `components/ui/*.css`) and a pack drives it with the same engine (Embla for
  Carousel). Add components with `yes n | npx shadcn add <name>` so the CLI never overwrites migrated files.
- The public home is the course wheel (`src/pages/index.astro`), served at `/` when the site is built (`server/http.js`,
  `build-site.js --home`). Keep its duties: projects.json, admin catalogue, telemetry pings, reviews link.
- French typography is automatic (`src/pipeline/typography.ts`): no-break spaces before ? ! ; : » and inside/after
  numbers. Any text a template renders from data goes through `frenchTypography()` too.
- After changing anything in `src/pipeline/`, clear Astro's content cache (`rm -rf node_modules/.astro .astro/data-store.json`)
  or use `node ../scripts/build-site.js`, which does it: cached Markdown is not re-rendered otherwise.
