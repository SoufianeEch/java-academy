# Platform audit & refactor plan (public site)

Date: 2027-01-01 · Branch: `feat/modular-platform` · Status: **inventory done, decisions taken (below), phase 1 in progress**

This is step 1 of the brief ("prioritized inventory first"). Every claim below comes from reading the code or from a
browser check against the sandbox copy; file references point at the evidence.

## Owner decisions (2027-01-01)

| Question | Decision |
|---|---|
| Public site tech | **Migrate to Astro + MDX** (static output; the Node API server stays as is behind it). This supersedes the "stays vanilla" line in §6: the contracts in §6 become Astro components, MDX directives and a shared manifest. |
| Migration strategy | **Course by course** in a new folder. The old page stays live until its replacement passes QA, then its URL redirects. |
| Student progress | **Browser only** (localStorage v2 with finish date + content rev per topic). |
| Content | **Rewrite all courses** with the topic template (§5), grounded **only** in the current text and the official PDFs in `resources/`. **The owner reviews each whole course before the next starts.** |
| Packs | **Mechanism + today's packs** (code-java, sql, uml, math). Rust / physics get a design note only. |

Course order: **RO first** (smallest, 31 topics; proves the math pack, figure frame, self-check and changelog without a code
studio), then **UML** (diagram-heavy), **BDD** (SQL lab), **Java** (largest, 156 topics + studio).

---

## 1. How the site is wired today

- **4 course pages, each a hand-written HTML file** (`java.html` 1035 lines, `base-de-donnees.html` 816, `coo-uml.html` 727,
  `recherche-operationnelle.html` 511). Each lists ~25–35 `<script>` tags by hand. `npm run check:pages` only *detects* drift.
- **Globals, no modules.** Everything hangs off `window.JA` (28 files), plus `window.JavaAcademyDiagram`,
  `window.JavaMarkdown`, `window.ROVisuals`, and `window.<COURSE>_CHAPTERS` arrays that the chapter files push into.
- **A course = data files + a `state.js` in code.** `js/courses/<course>/state.js` (8–21 KB each) turns the raw chapter arrays
  into `JA.COURSE`, and holds storage keys, AI tutor context, "pillar" grouping and onboarding text. So a course's
  identity lives partly in code and partly in its HTML page.
- **Content** is Markdown-in-JS (`String.raw`) rendered by `js/core/markdown.js` (58 KB), with two extension points:
  - `:::type Title` containers (callouts and special blocks);
  - fenced code blocks (```` ```diagram ````, language highlighting).
  Both are **hard-coded** inside `markdown.js` (block table at lines 10–25, special cases at ~765, ~1030, ~1048, and
  `codeBlockHtml` at ~458).
- **Feature flags** exist end to end (admin → `server/platform-config.js` → `/api/config` → `js/core/env.js`), but each flag
  is declared in **three places**: `FLAG_DEFS` on the server, a hand-written `if (flags.x === false) hide(...)` in `env.js`,
  and the feature's own code.
- **Progress** is `completed: [topicId…]` in localStorage per course (`js/courses/*/state.js`). No timestamps, no content
  version, not synced to the account.

## 2. Feature inventory (prioritized)

Priority: **P1** = blocks the brief's goals (decoupling, admin control, updates). **P2** = high value. **P3** = later.

| Feature | Where | Size | Coupling today | Admin-controllable | Priority |
|---|---|---|---|---|---|
| Diagram engine (flow, nested, tree, class, sequence, state, use case, package, activity, memory) + zoom/export UI | `js/core/diagram.js` | 212 KB | Standalone global ✅ but one monolith; type list hard-coded in `render()`; markdown knows it by name | No | **P1** |
| Markdown / block renderer | `js/core/markdown.js` | 58 KB | Knows `JavaAcademyDiagram` and `ROVisuals` by name; every new block type = edit this file | No | **P1** |
| Math visuals (lp2d, graph, bnb) | `js/courses/ro/ro-visuals.js` | 28 KB | Reached through a hard-coded `:::ro-visual` branch in markdown; hydrated by **monkey-patching** `JA.renderCourse` (`ro-ui.js:39`) | No | **P1** |
| Feature flags / catalog / banner | `server/platform-config.js`, `js/core/env.js` | — | 3 places per flag | Yes (flags, catalog) | **P1** |
| Course shell (sidebar, topics, progress, revision mode) | `js/core/course.js`, `app.js` | 41 + 34 KB | Shared ✅; reads per-course globals | Catalog status only | **P1** (progress model) |
| Course pages | `*.html` | 3.1 k lines | Duplicated head/tail, per-page onboarding copy | No | **P2** |
| AI tutor | `js/core/ai-tutor.js` | 67 KB | Shared; per-course context injected from `state.js` | Flag | P2 |
| PDF source snapshots + lightbox | `source-stack.js`, `source-lightbox.js` | 11 + ? KB | Shared ✅ | Flag | P3 |
| Java Studio (Monaco, LSP, terminal, multi-file playground, Swing runner, UML view) | `js/courses/java/*` | ~250 KB | Page-specific; flags for terminal / UML | Partial | P2 (becomes the "code pack") |
| SQL Lab (SQLite/MySQL WASM, editor, terminal, ER workbench) | `js/courses/bdd/*` | ~250 KB (`sql-workbench.js` alone 131 KB) | Page-specific | Partial | P2 ("sql pack") |
| UML Workbench (canvas, editor, validator, Java export) | `js/courses/uml/*` | ~155 KB | Uses the diagram engine's `parse`/`validateSpec` ✅ | Flag (export) | P2 ("uml pack") |
| Winter decoration | `js/winter.js` | 73 KB | Loaded and parsed on **every** page, all year | Flag (seasonal) | **P1 quick win** (lazy-load) |
| Search, review nudge, auth (OTP), icons, runtime | `js/core/*` | — | Shared ✅ | Partly | P3 |
| Global stylesheet | `css/styles.css` | 185 KB | One file for everything | — | P2 (split with the packs) |

**Not present today:** self-check questions or quizzes (no `quiz`/`qcm` anywhere), an update/changelog mechanism for
students, a per-topic content version.

## 3. Coupling problems to fix (the "why")

1. **Adding a widget = editing the core renderer.** `markdown.js` special-cases `diagram`, `ro-visual`, `enonce`, `simplex`.
   A new subject (Rust, physics) would add more branches to the same 58 KB file.
2. **Hydration by monkey-patching.** `ro-ui.js` wraps `JA.renderCourse`. A second feature doing the same would silently
   depend on script order. There is no "lesson rendered" event.
3. **Flags declared three times** (server list, client `if`s, the feature). Forgetting one means a toggle that does nothing.
4. **Course identity split** between the HTML page, `state.js` and the data files. Adding a course means copying a
   900-line page.
5. **Two figure systems.** Diagrams and RO visuals each build their own frame (header, zoom, export) with different
   sizes and styling.
6. **Progress has no notion of time or version**, so "updated since you completed" cannot be computed.

## 4. Visual inconsistencies found (browser check, desktop 1440 px + phone 390 px)

- RO visuals vs diagrams: a different header (smaller title and zoom buttons), their own palette, different label fonts.
- Diagrams without a title show a generic "Schéma" (Java ch1, BDD ch1). The title should come from the content.
- Node subtitles and edge labels use the monospace font, even when they aren't code.
- Java split view: a 3-node diagram is clipped on the right with no visual hint that it scrolls.
- RO section summary shows raw LaTeX in a monospace font (`$\max Z = 3x1 + 2x2$`, "Approfondir le sujet", ch2).
- Example cards: "Code" (outline), "Charger" (filled grey) and "Exécuter" (tinted) are three button styles in one row.
- Onboarding modals: each page has its own hard-coded copy and structure (Java vs RO differ).
- No horizontal overflow on any page at 390 px ✅. No console errors ✅ (BDD's WASM 404s are a sandbox artefact).

## 5. Content observations (for students)

- Strong pattern already in place: **L'essentiel** first, then **Approfondir le sujet** (progressive disclosure).
- The callout vocabulary varies by course. Java uses analogie / astuce / refs / piège richly (45 pièges, 20 analogies).
  BDD and UML mostly use only source / diagram / exam. RO has énoncé / correction / simplex.
- Course depth is uneven: Java 156 topics, UML 79, BDD 38, RO 31.
- Missing for learning: stated objectives per topic, a worked example in a fixed place, and a short self-check at the end.

**Proposed topic template** (same for every subject; widgets change, the structure does not):
1. *Objectifs* (2–3 bullets: "after this you can…")
2. *L'essentiel* (the rule, in plain words)
3. *Intuition* (analogy or visual: diagram / plot / visualizer)
4. *Exemple guidé* (worked example, runnable where the pack allows)
5. *Pièges* (common mistakes)
6. *À toi* (exercise or interactive task)
7. *Auto-évaluation* (2–4 quick questions, answers revealed) → then "Marquer terminé"

## 6. Target architecture (proposal)

Stays **vanilla JS, zero runtime dependencies, no framework** (the public site is fast and static-hostable today; keeping it
that way avoids bloat). Four small contracts:

| Contract | Shape | Replaces |
|---|---|---|
| **Event bus** `JA.events` | `on/off/emit`: `lesson:rendered`, `topic:completed`, `config:ready`, `theme:changed` | monkey-patching, ad-hoc `CustomEvent`s |
| **Block registry** `JA.blocks.register(name, { render(body, meta, ctx) → html, hydrate(el, ctx), feature })` | one entry per `:::name` / ```` ```name ```` | hard-coded branches in `markdown.js` |
| **Diagram type registry** `Diagram.registerType(name, { parse, normalize, render })` | core keeps layout and SVG primitives plus the shared **figure frame** (title, zoom, export) | `render()`'s `if (type === …)` chain; lets RO visuals use the same frame |
| **Feature manifest** `features/manifest.json` | `{ id, name, description, course, default, seasonal?, blocks[], scripts[], styles[] }` | `FLAG_DEFS` + `env.js` ifs. The server reads it, the admin lists it automatically, and the client skips blocks and scripts of disabled features |

**Packs** group features per domain. A course manifest lists the packs it uses, and a page loads only those:

- `pack-code-java` (today's Java Studio), `pack-sql`, `pack-uml`, `pack-math` (KaTeX + lp2d / graph / B&B + a generic
  function plotter + step-by-step derivation block).
- Later: `pack-code-rust` (runner + ownership / borrow visualizer), `pack-physics` (simulation widget). They plug in through
  the same contracts with no core edits.

**Course manifest** `data/<course>/course.json`: id, title, packs, chapters, AI-tutor context, onboarding text, pillars.
A small build step generates the 4 course pages from one template (`npm run build` already exists), so adding a course =
one folder.

## 7. Updates & change tracking for students (design)

- Each topic gets `rev` (integer) and `updated` (date). `data/<course>/changelog.js` lists
  `{ date, topicId, rev, kind: added | revised | demo, note }`.
- Progress becomes `{ [topicId]: { doneAt, rev } }`. Old `completed: []` is migrated as "done at current rev", so nobody
  gets flooded with badges on day one.
- UI: an "Mis à jour" badge on topics where `topic.rev > done.rev`, a course-level "Nouveautés" panel filtered to what the
  student already finished, and the option to re-mark as read.
- Admin: a Content screen (modules → chapters → topics with rev, widgets used, and which features they need) and the
  changelog. Optionally, the banner can announce a big update.
- Lifecycle rule: content edits that change meaning bump `rev` and add a changelog line. Typo fixes don't.
  `npm run check` enforces that a bumped `rev` has a changelog entry.

## 8. Module ingestion workflow (design, documented later as `docs/ADDING-A-MODULE.md`)

1. Collect the sources (PDF / links / notes), plus web search for gaps. Record them in `data/<course>/sources.md`.
2. Propose the chapter → topic outline using the topic template (§5).
3. Ask scope questions: level, exam focus, depth, language, what to leave out.
4. Recommend packs and widgets per chapter (e.g. "ownership visualizer for ch3"), justified by the subject's core mental model.
5. Generate the course folder from the template. Fill in one chapter, review it, then the rest. QA script, then the changelog.

## 9. Execution order

**Phase 1 (now, after owner decisions):**
1. Event bus + block registry; move `diagram`, `ro-visual`, `enonce`, `simplex` out of `markdown.js` into registered blocks.
2. Diagram engine: type registry + a shared figure frame; RO visuals adopt the frame (fixes the visual split).
3. Feature manifest: generate the server flag list and client gating from it; lazy-load `winter.js`.
4. The visual fixes listed in §4.

**Phase 2:** course manifests + generated pages; progress v2 + changelog + "Mis à jour" badges; admin Content screen.
**Phase 3:** content pass with the topic template (pilot chapter first); ingestion doc; new packs when a new subject arrives.
**Backlog (do not build yet):** distill the architecture into a reusable project-bootstrap skill with on-demand rule loading.

Verification for every step: `npm run build:check`, the existing QA scripts, and a Playwright pass comparing before and
after screenshots of every course.
