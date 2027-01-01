/**
 * The course Markdown pipeline (Sätteri mdast plugins). It applies the block registry (./blocks.ts):
 *
 *  - math:        $…$ / $$…$$ → KaTeX HTML at build time (no KaTeX JavaScript reaches the student)
 *  - fences:      ```diagram / ```lp2d / … → a figure in the shared frame
 *  - directives:  :::piege[Titre] … ::: → a semantic container; unknown names fail the build
 *  - self-check:  GFM task lists inside :::autoeval → an interactive quiz
 *
 * It also records which blocks a topic uses in `frontmatter.blocks`, so the page loads only the packs it needs.
 * Unknown blocks and invalid widget data throw: content mistakes surface at build time, never as a blank figure.
 */
import katex from "katex";
import { defineMdastPlugin } from "satteri";
import { DIRECTIVES, FENCES } from "./blocks";
import { numberingPlugin, type Num } from "./numbering";
import { frenchTypography } from "./typography";
import { iconSvg } from "../lib/icons";

const numOf = (node: unknown, key: string): Num | undefined => (node as { data?: { la?: Record<string, Num> } }).data?.la?.[key];
/**
 * Generated HTML (KaTeX, figures) is spliced into the tree as a raw string that Sätteri re-parses as Markdown. A literal
 * "~" (KaTeX's tilde accent), "*", "_" or backtick between tags would then become strikethrough/emphasis and break the
 * nesting (the browser drops the rest of the page). Escape them as entities in text content; they render the same.
 */
function protectRaw(html: string): string {
  return html.replace(/>([^<]+)</g, (_m, text: string) => `>${text.replace(/[~*_`]/g, (c) => `&#${c.charCodeAt(0)};`)}<`);
}

/** Longest inline formula allowed; longer ones wrap mid-expression and belong in a display block ($$ … $$). */
const INLINE_MATH_MAX = 60;

type Ctx = Parameters<NonNullable<Parameters<typeof defineMdastPlugin>[0]["math"]>>[1];
type AnyNode = { type: string; children?: AnyNode[]; value?: string; checked?: boolean | null; data?: Record<string, unknown> } & Record<string, unknown>;

function used(ctx: Ctx, name: string) {
  const astro = ((ctx.data as Record<string, any>).astro ??= {});
  const fm = (astro.frontmatter ??= {});
  const list: string[] = (fm.blocks ??= []);
  if (!list.includes(name)) list.push(name);
}

function where(ctx: Ctx): string {
  return ctx.fileURL ? ctx.fileURL.pathname.split("/content/")[1] ?? ctx.fileURL.pathname : "markdown";
}

function tex(value: string, displayMode: boolean, ctx: Ctx): string {
  try {
    return katex.renderToString(value, { displayMode, throwOnError: true, strict: "ignore", output: "htmlAndMathml" });
  } catch (err) {
    throw new Error(`${where(ctx)}: invalid LaTeX "${value.slice(0, 80)}" (${(err as Error).message})`);
  }
}

/** Parses fence meta like `title="Résolution graphique" id=fig-1`. */
function parseMeta(meta: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!meta) return out;
  for (const m of meta.matchAll(/(\w+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g)) out[m[1]] = m[2] ?? m[3] ?? m[4] ?? "";
  return out;
}

const mathPlugin = defineMdastPlugin({
  name: "la-math",
  inlineMath(node, ctx) {
    used(ctx, "math");
    if (node.value.length > INLINE_MATH_MAX) {
      throw new Error(`${where(ctx)}: inline formula too long (${node.value.length} chars): "${node.value.slice(0, 50)}…". Put it in a display block ($$ … $$) or split it.`);
    }
    ctx.replaceNode(node, { raw: protectRaw(tex(node.value, false, ctx)), mdxExpressions: false });
  },
  math(node, ctx) {
    used(ctx, "math");
    const n = numOf(node, "eq");
    const html = n
      ? `<div class="equation" id="${n.id}"><div class="equation__body">${tex(node.value, true, ctx)}</div><span class="equation__num">(${n.label})</span></div>`
      : `<div class="equation"><div class="equation__body">${tex(node.value, true, ctx)}</div></div>`;
    ctx.replaceNode(node, { raw: protectRaw(html), mdxExpressions: false });
  },
});

const fencePlugin = defineMdastPlugin({
  name: "la-fences",
  code(node, ctx) {
    const lang = (node.lang ?? "").toLowerCase();
    const block = FENCES[lang];
    if (!block) return; // ordinary code block: left to syntax highlighting
    const meta = parseMeta(node.meta);
    let html: string | null;
    try {
      const n = numOf(node, "fig");
      html = block.render(node.value, { title: meta.title, id: meta.id ?? n?.id, label: n ? `Figure ${n.label}` : undefined });
    } catch (err) {
      throw new Error(`${where(ctx)}: ${(err as Error).message}`);
    }
    if (!html) return;
    used(ctx, lang);
    const featureAttr = block.feature ? ` data-feature="${block.feature}"` : "";
    ctx.replaceNode(node, { raw: protectRaw(featureAttr ? html.replace(/^<(\w+) /, `<$1${featureAttr} `) : html), mdxExpressions: false });
  },
});

function className(...names: string[]) {
  return [...new Set(names.filter(Boolean))];
}

/** Turns `:::autoeval` task lists into quiz markup. Authoring:
 *
 *   1. Question ?
 *      - [ ] wrong answer
 *      - [x] right answer
 *
 *      > Why (shown after answering)
 */
function shapeSelfCheck(container: AnyNode, ctx: Ctx) {
  const list = container.children?.find((c) => c.type === "list");
  if (!list) throw new Error(`${where(ctx)}: :::autoeval needs a numbered list of questions`);
  ctx.setField(list as never, "data", { hName: "ol", hProperties: { className: ["selfcheck__list"] } });
  list.children?.forEach((question, qi) => {
    ctx.setField(question as never, "data", { hName: "li", hProperties: { className: ["selfcheck__question"], dataQuestion: String(qi + 1) } });
    const options = question.children?.find((c) => c.type === "list");
    const opts = options?.children ?? [];
    if (!options || opts.length < 2 || !opts.some((o) => o.checked === true)) {
      throw new Error(`${where(ctx)}: self-check question ${qi + 1} needs at least 2 options with one marked [x]`);
    }
    ctx.setField(options as never, "data", { hName: "ul", hProperties: { className: ["selfcheck__options"] } });
    for (const opt of opts) {
      const correct = opt.checked === true;
      // Drop the task-list checkbox (it would show the answer); keep the choice as data for the script.
      ctx.setField(opt as never, "checked" as never, null as never);
      ctx.setField(opt as never, "data", { hName: "li", hProperties: { className: ["selfcheck__option"], dataCorrect: correct ? "1" : "0" } });
    }
    const why = question.children?.find((c) => c.type === "blockquote");
    if (why) ctx.setField(why as never, "data", { hName: "div", hProperties: { className: ["selfcheck__why"], hidden: true } });
  });
}

const SIMPLEX_MARKERS = new Set(["enter", "leave", "pivot", "min", "rhs", "ratio", "obj", "ok"]);

/** :::simplex tables: `[pivot]$2$` → the cell gets class simplex__cell--pivot and the marker is removed. */
function shapeSimplex(container: AnyNode, ctx: Ctx, label?: AnyNode) {
  const tables = (container.children ?? []).filter((c) => c.type === "table");
  if (!tables.length) throw new Error(`${where(ctx)}: :::simplex needs a table`);
  const n = numOf(tables[0], "tab");
  if (n && label) ctx.prependChild(label as never, { raw: `<span class="caption__label">Tableau ${n.label}</span> `, mdxExpressions: false } as never);
  if (n) ctx.setAttribute(container as never, "id", n.id);
  for (const table of tables) {
    ctx.setField(table as never, "data", { hName: "table", hProperties: { className: ["simplex__table"] } });
    table.children?.forEach((row, ri) => {
      const rowMarks: string[] = [];
      row.children?.forEach((cell) => {
        const first = cell.children?.[0];
        const m = first?.type === "text" ? /^\[([a-z]+)\]\s*/.exec(first.value ?? "") : null;
        if (!m) return;
        if (!SIMPLEX_MARKERS.has(m[1])) throw new Error(`${where(ctx)}: unknown Simplex marker [${m[1]}] (row ${ri + 1})`);
        ctx.setField(first as never, "value" as never, (first!.value ?? "").slice(m[0].length) as never);
        ctx.setField(cell as never, "data", { hProperties: { className: [`simplex__cell--${m[1]}`] } });
        if (m[1] === "leave" || m[1] === "obj") rowMarks.push(m[1]);
      });
      if (rowMarks.length) ctx.setField(row as never, "data", { hProperties: { className: rowMarks.map((k) => `simplex__row--${k}`) } });
    });
  }
}

const directivePlugin = defineMdastPlugin({
  name: "la-directives",
  /** A paragraph that is only colons is a fence that closed the wrong block: fail instead of printing ":::". */
  paragraph(node, ctx) {
    const text = ctx.textContent(node).trim();
    if (/^:{3,}\s*$/.test(text) || /^:{3,}[a-z]/.test(text)) {
      throw new Error(`${where(ctx)}: stray "${text.slice(0, 20)}" in the text. A nested block needs fewer colons than its parent (outer :::: … inner :::).`);
    }
  },
  containerDirective(node, ctx) {
    const block = DIRECTIVES[node.name];
    if (!block) {
      const known = Object.keys(DIRECTIVES).join(", ");
      throw new Error(`${where(ctx)}: unknown block ":::${node.name}". Known blocks: ${known}. Add new ones to site/src/pipeline/blocks.ts`);
    }
    used(ctx, node.name);
    const children = node.children as unknown as AnyNode[];
    const label = children.find((c) => c.type === "paragraph" && (c.data as Record<string, unknown> | undefined)?.directiveLabel);
    const titleTag = block.collapsible ? "summary" : "p";
    const titleClass = block.collapsible ? "block__summary" : "block__title";

    const iconNode = block.icon ? { type: "html", value: iconSvg(block.icon, "icon block__icon") } : null;
    if (label) {
      ctx.setField(label as never, "data", { hName: titleTag, hProperties: { className: [titleClass] } });
      if (iconNode) ctx.prependChild(label as never, iconNode as never);
    } else if (block.title) {
      const firstTable = node.name === "simplex" ? children.find((c) => c.type === "table") : undefined;
      const n = firstTable ? numOf(firstTable, "tab") : undefined;
      ctx.prependChild(node, { type: "paragraph", data: { hName: titleTag, hProperties: { className: [titleClass] } }, children: [...(iconNode ? [iconNode] : []), { type: "text", value: n ? `Tableau ${n.label} · ${block.title}` : block.title }] } as never);
    }

    const attrs = node.attributes ?? {};
    const props: Record<string, unknown> = { className: className("block", `block--${block.variant}`, `block--${node.name}`) };
    if (attrs.id) props.id = attrs.id;
    if (block.feature) props.dataFeature = block.feature;
    if (block.element === "aside") props.role = "note";
    ctx.setField(node, "data", { hName: block.element, hProperties: props });

    if (node.name === "autoeval") shapeSelfCheck(node as unknown as AnyNode, ctx);
    if (node.name === "simplex") shapeSimplex(node as unknown as AnyNode, ctx, label);
  },
});

/** Plain tables become numbered figures: <figure class="table-figure"> with "Tableau 2.3.1" and an optional caption,
 *  written as a paragraph starting with ": " right after the table (Pandoc style). Simplex tables are handled above. */
const tablePlugin = defineMdastPlugin({
  name: "la-tables",
  table(node, ctx) {
    const n = numOf(node, "tab");
    if (!n) return;
    const parent = ctx.parent(node) as unknown as AnyNode | undefined;
    if (parent?.type === "containerDirective" && (parent as { name?: string }).name === "simplex") return;
    const siblings = (parent?.children ?? []) as AnyNode[];
    const next = siblings[siblings.indexOf(node as unknown as AnyNode) + 1];
    let caption = "";
    if (next?.type === "paragraph") {
      const text = ctx.textContent(next as never);
      if (text.startsWith(": ")) {
        caption = text.slice(2).trim();
        ctx.removeNode(next as never);
      }
    }
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
    const open = `<figure class="table-figure" id="${n.id}"><figcaption class="table-figure__caption"><span class="caption__label">Tableau ${n.label}</span>${caption ? ` ${esc(caption)}` : ""}</figcaption><div class="table-figure__scroll">`;
    ctx.replaceNode(node, [{ raw: open, mdxExpressions: false }, node as never, { raw: "</div></figure>", mdxExpressions: false }] as never);
  },
});

/** French typography on every text node (no lone "?" or ":" at a line start, no number split from its word). */
const typographyPlugin = defineMdastPlugin({
  name: "la-typography",
  text(node, ctx) {
    const next = frenchTypography(node.value);
    if (next !== node.value) ctx.setField(node as never, "value" as never, next as never);
  },
});

export const coursePlugins = [numberingPlugin, typographyPlugin, mathPlugin, fencePlugin, directivePlugin, tablePlugin];
