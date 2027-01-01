/**
 * THE BLOCK REGISTRY: every content block the course Markdown understands, in one place.
 *
 *   :::name[Optional title]     → a directive block (prose container: callout, exercise, self-check…)
 *   ```name  (fenced code)      → a fence widget (data-driven figure: diagram, lp2d plot, graph…)
 *
 * Adding a block = one entry here (plus its pack's CSS/JS if it needs any). Nothing else in the site
 * changes: the Markdown pipeline, the page and the pack loader all read this table.
 *
 * `pack` groups blocks by domain so a page only loads the client code it uses. `feature` links a block to
 * a feature-flag id from features/manifest.json so the admin console can switch it off.
 */
import { existsSync, readFileSync } from "node:fs";
import { diagramEngine, mathVisuals, REPO } from "./engines";
import { figureHtml, escapeHtml } from "./figure";
import { frenchTypography as fr } from "./typography";
import { iconSvg } from "../lib/icons";

export type PackId = "core" | "figure" | "math" | "selfcheck" | "carousel";

/** Site root for repo assets (assets/…): the courses live under <root>cours/, the old site's assets at <root>assets/. */
const ASSET_ROOT = (process.env.SITE_BASE || "/cours/").replace(/cours\/$/, "");

export type DirectiveBlock = {
  kind: "directive";
  /** HTML element for the container. */
  element: "aside" | "section" | "div" | "details";
  /** Default title when the author gives none. `null` = no title bar. */
  title: string | null;
  /** Visual family: a callout tone shared by several blocks, or a dedicated layout. */
  variant: string;
  pack: PackId;
  feature?: string;
  /** Rendered collapsed (exercise solutions, corrections). */
  collapsible?: boolean;
  /** Remix icon shown before the title. */
  icon?: string;
};

export type FenceBlock = {
  kind: "fence";
  pack: PackId;
  feature?: string;
  /** Returns the figure HTML, or null to fall back to a plain code block. */
  render(source: string, meta: FenceMeta): string | null;
};

export type FenceMeta = { title?: string; id?: string; label?: string };

/* ----------------------------------------------------------------------------------------------------------
   Directive blocks. The vocabulary is the one the courses already use (piège, astuce, analogie…), plus the
   topic-template blocks (essentiel, intuition, exemple, exercice, solution, autoeval).
   ---------------------------------------------------------------------------------------------------------- */
export const DIRECTIVES: Record<string, DirectiveBlock> = {
  // Topic template
  essentiel: { kind: "directive", element: "section", title: "L’essentiel", variant: "essentiel", pack: "core", icon: "lightbulb-flash-line" },
  intuition: { kind: "directive", element: "aside", title: "Intuition", variant: "intuition", pack: "core", icon: "eye-line" },
  exemple: { kind: "directive", element: "section", title: "Exemple guidé", variant: "exemple", pack: "core", icon: "flask-line" },
  exercice: { kind: "directive", element: "section", title: "À vous de jouer", variant: "exercice", pack: "core", icon: "pencil-line" },
  solution: { kind: "directive", element: "details", title: "Voir la solution", variant: "solution", pack: "core", collapsible: true, icon: "checkbox-circle-line" },
  autoeval: { kind: "directive", element: "section", title: "Auto-évaluation", variant: "autoeval", pack: "selfcheck", icon: "question-answer-line" },

  // Callouts (existing vocabulary)
  piege: { kind: "directive", element: "aside", title: "Piège classique", variant: "callout-red", pack: "core", icon: "error-warning-line" },
  astuce: { kind: "directive", element: "aside", title: "Astuce", variant: "callout-green", pack: "core", icon: "magic-line" },
  analogie: { kind: "directive", element: "aside", title: "En mots simples", variant: "callout-accent", pack: "core", icon: "chat-smile-2-line" },
  definition: { kind: "directive", element: "aside", title: "Définition", variant: "callout-accent", pack: "core", icon: "book-2-line" },
  theoreme: { kind: "directive", element: "aside", title: "Théorème", variant: "callout-accent", pack: "core", icon: "shield-check-line" },
  memo: { kind: "directive", element: "aside", title: "À retenir", variant: "callout-neutral", pack: "core", icon: "bookmark-line" },
  exam: { kind: "directive", element: "aside", title: "À l’examen", variant: "callout-amber", pack: "core", icon: "graduation-cap-line" },
  refs: { kind: "directive", element: "aside", title: "Pour aller plus loin", variant: "callout-neutral", pack: "core", icon: "links-line" },

  // Math pack: a Simplex tableau. Cells may start with a marker: [enter] [leave] [pivot] [min] [rhs] [ratio] [obj] [ok]
  simplex: { kind: "directive", element: "section", title: "Tableau du Simplexe", variant: "simplex", pack: "core", icon: "table-line" },

  // TD / exam material
  enonce: { kind: "directive", element: "section", title: "Énoncé", variant: "enonce", pack: "core", icon: "file-text-line" },
  correction: { kind: "directive", element: "details", title: "Correction", variant: "solution", pack: "core", collapsible: true, icon: "checkbox-circle-line" },
};

/* ----------------------------------------------------------------------------------------------------------
   Fence widgets. Rendered at build time: the student receives SVG, not a renderer.
   ---------------------------------------------------------------------------------------------------------- */
function mathVisual(kind: string): FenceBlock["render"] {
  return (source, meta) => {
    let spec: Record<string, unknown>;
    try {
      spec = JSON.parse(source);
    } catch (err) {
      throw new Error(`\`\`\`${kind}: invalid JSON (${(err as Error).message})`);
    }
    spec.type = kind;
    const parts = (mathVisuals() as unknown as { renderParts(s: unknown, t?: string): null | Record<string, string> }).renderParts(spec, meta.title);
    if (!parts) throw new Error(`\`\`\`${kind}: the math engine could not render this spec`);
    return figureHtml({ kind: `math-${kind}`, title: meta.title || parts.title, label: meta.label, body: parts.svg, controls: parts.controls, note: parts.note, id: meta.id, hook: "ro-visual-block" });
  };
}

export const FENCES: Record<string, FenceBlock> = {
  diagram: {
    kind: "fence",
    pack: "figure",
    render(source, meta) {
      const svg = diagramEngine().render(source);
      if (!svg) throw new Error("```diagram: the diagram engine returned nothing (check the DSL)");
      const title = meta.title || /^\s*title:\s*(.+)$/m.exec(source)?.[1]?.trim();
      if (!title) throw new Error("```diagram: every diagram needs a title (title: … in the DSL or title=\"…\" on the fence)");
      return figureHtml({ kind: "diagram", title, label: meta.label, body: svg, id: meta.id });
    },
  },
  /**
   * Official PDF pages (snapshots under assets/). One `path | caption` per line. Admin flag: sourceSnapshots.
   * Rendered as the shadcn Carousel, a snap-scrolling row of cards (carousel pack); without JS the row scrolls natively.
   */
  source: {
    kind: "fence",
    pack: "carousel",
    feature: "sourceSnapshots",
    render(source, meta) {
      const items = source.split("\n").map((l) => l.trim()).filter(Boolean).map((line) => {
        const [path, ...caption] = line.replace(/^[-*]\s*/, "").split("|");
        const src = path.trim();
        if (!/^assets\/[\w./-]+$/.test(src)) throw new Error(`\`\`\`source: "${src}" is not an assets/… path`);
        if (!existsSync(`${REPO}/${src}`)) throw new Error(`\`\`\`source: ${src} does not exist`);
        return { src: ASSET_ROOT + src, caption: fr(caption.join("|").trim()) };
      });
      if (!items.length) throw new Error("```source: no pages listed");
      const title = fr(meta.title || "Document officiel");
      const n = items.length;
      // Same DOM and classes as the shadcn Carousel (components/ui/carousel.tsx); the carousel pack drives it with
      // Embla (the engine the shadcn component wraps) card row (neighbours peek, snap to the centre).
      const slides = items.map((it, i) =>
        `<div class="ui-carousel-item ui-carousel-item--x ui-carousel-item--card sources__slide" data-slot="carousel-item" role="group" aria-roledescription="diapositive" aria-label="${i + 1}\u00A0sur\u00A0${n}" data-caption="${escapeHtml(it.caption)}">` +
        `<a class="sources__zoom" href="${escapeHtml(it.src)}" target="_blank" rel="noopener" title="Ouvrir en taille réelle"><img src="${escapeHtml(it.src)}" alt="${escapeHtml(it.caption || title)}" loading="lazy" decoding="async"></a>` +
        `</div>`,
      ).join("");
      const btn = (dir: "previous" | "next", label: string, icon: string) =>
        `<button type="button" class="ui-button group/button ui-button--variant-outline ui-button--size-icon-sm ui-carousel-${dir} ui-carousel-${dir}--x" data-slot="carousel-${dir}" data-carousel-${dir}>${iconSvg(icon)}<span class="visually-hidden">${label}</span></button>`;
      const thumbs = items.slice(0, 3).map((it) => `<img src="${escapeHtml(it.src)}" alt="" loading="lazy" decoding="async">`).join("");
      const carousel =
        `<div class="ui-carousel sources__carousel" data-slot="carousel" data-carousel role="region" aria-roledescription="carrousel" aria-label="${escapeHtml(title)}" tabindex="0">` +
        `<div class="ui-carousel__viewport" data-slot="carousel-content"><div class="ui-carousel__track ui-carousel__track--x">${slides}</div></div>` +
        (n > 1 ? btn("previous", "Diapositive précédente", "arrow-left-s-line") + btn("next", "Diapositive suivante", "arrow-right-s-line") : "") +
        `</div>`;
      const below =
        `<p class="sources__caption" data-carousel-caption aria-live="polite">${escapeHtml(items[0].caption)}</p>` +
        (n > 1 ? `<p class="sources__counter" data-carousel-count>1\u00A0/\u00A0${n}</p>` : "");
      return `<details class="sources"><summary class="sources__summary">` +
        `<span class="sources__badge">${iconSvg("file-pdf-2-line")}PDF officiel</span>` +
        (n > 1 ? `<span class="sources__thumbs" aria-hidden="true">${thumbs}</span>` : "") +
        `<span class="sources__title">${escapeHtml(title)}</span><span class="sources__count">${n}\u00A0page${n > 1 ? "s" : ""}</span></summary>` +
        `<div class="sources__body">${carousel}${below}</div></details>`;
    },
  },
  lp2d: { kind: "fence", pack: "math", render: mathVisual("lp2d") },
  graph: { kind: "fence", pack: "math", render: mathVisual("graph") },
  bnb: { kind: "fence", pack: "math", render: mathVisual("bnb") },
};

/* Every `feature` must be a flag the admin can actually toggle (features/manifest.json at the repo root). */
const FLAG_IDS = new Set(
  (JSON.parse(readFileSync(`${REPO}/features/manifest.json`, "utf8")) as { features: { id: string }[] }).features.map((f) => f.id),
);
for (const [name, block] of Object.entries({ ...DIRECTIVES, ...FENCES })) {
  if (block.feature && !FLAG_IDS.has(block.feature)) {
    throw new Error(`Block "${name}" uses feature "${block.feature}", which is not in features/manifest.json`);
  }
}

/** Packs whose client script must be loaded for a given list of used blocks. */
export function packsFor(blocks: Iterable<string>): PackId[] {
  const out = new Set<PackId>();
  for (const name of blocks) {
    const block = DIRECTIVES[name] ?? FENCES[name];
    if (block) out.add(block.pack);
    if (FENCES[name] && FENCES[name].pack !== "core") out.add("figure"); // figure widgets sit in the shared frame
  }
  return [...out];
}

export { escapeHtml };
