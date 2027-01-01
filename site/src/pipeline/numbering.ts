/**
 * Paper-style numbering, assigned once per topic in document order (runs before the other course plugins).
 *
 * A topic is numbered <chapter>.<position> (2.3 = third topic of chapter 2, as on the original course page). Inside it:
 *   ## heading   → 2.3.1, 2.3.2            id s2-3-1
 *   ### heading  → 2.3.1.1                 id s2-3-1-1
 *   $$ … $$      → (2.3.1)                 id eq-2-3-1
 *   table        → Tableau 2.3.1           id tab-2-3-1   (Simplex tableaux included)
 *   figure fence → Figure 2.3.1            id fig-2-3-1   (diagram, lp2d, graph, bnb)
 *
 * Ids are positional on purpose: they say where a thing is, not what it says, so they survive rewording and can be
 * reused by any feature (deep links, the AI tutor, the changelog). The other plugins read `data.la`.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineMdastPlugin } from "satteri";

const FIGURE_FENCES = new Set(["diagram", "lp2d", "graph", "bnb"]);

export type Num = { label: string; id: string };

/** "2.3" for .../courses/ro/ch2/03-forme-standard.md, from course.json and the siblings' `order:`. */
export function topicNumber(file: string): string | null {
  const dir = path.dirname(file);
  const courseDir = path.dirname(dir);
  const chapterId = path.basename(dir);
  let chapters: { id: string; number: number }[];
  try {
    chapters = JSON.parse(readFileSync(path.join(courseDir, "course.json"), "utf8")).chapters;
  } catch {
    return null;
  }
  const chapter = chapters.find((c) => c.id === chapterId);
  if (!chapter) return null;
  const orderOf = (f: string) => Number(/^order:\s*(\d+)/m.exec(readFileSync(path.join(dir, f), "utf8"))?.[1] ?? 0);
  const siblings = readdirSync(dir).filter((f) => f.endsWith(".md")).sort((a, b) => orderOf(a) - orderOf(b));
  const pos = siblings.indexOf(path.basename(file)) + 1;
  return pos > 0 ? `${chapter.number}.${pos}` : null;
}

type Counters = { prefix: string; h2: number; h3: number; eq: number; tab: number; fig: number };

function counters(ctx: { data: Record<string, any>; fileURL: URL | undefined }): Counters {
  if (!ctx.data.laNum) {
    const prefix = ctx.fileURL ? topicNumber(fileURLToPath(ctx.fileURL)) ?? "0" : "0";
    ctx.data.laNum = { prefix, h2: 0, h3: 0, eq: 0, tab: 0, fig: 0 } satisfies Counters;
  }
  return ctx.data.laNum;
}

const dash = (s: string) => s.replaceAll(".", "-");

function mark(ctx: any, node: any, key: string, num: Num) {
  ctx.setField(node, "data", { ...(node.data ?? {}), la: { ...(node.data?.la ?? {}), [key]: num } });
}

export const numberingPlugin = defineMdastPlugin({
  name: "la-numbering",
  heading(node, ctx) {
    const c = counters(ctx as never);
    if (node.depth === 2) {
      c.h2 += 1;
      c.h3 = 0;
    } else if (node.depth === 3 && c.h2 > 0) {
      c.h3 += 1;
    } else return;
    const label = node.depth === 2 ? `${c.prefix}.${c.h2}` : `${c.prefix}.${c.h2}.${c.h3}`;
    ctx.setField(node, "data", { ...(node.data ?? {}), hProperties: { id: `s${dash(label)}`, className: ["heading"] } });
    ctx.prependChild(node, { raw: `<span class="heading__num">${label}</span>`, mdxExpressions: false } as never);
  },
  math(node, ctx) {
    const c = counters(ctx as never);
    c.eq += 1;
    const label = `${c.prefix}.${c.eq}`;
    mark(ctx, node, "eq", { label, id: `eq-${dash(label)}` });
  },
  table(node, ctx) {
    const c = counters(ctx as never);
    c.tab += 1;
    const label = `${c.prefix}.${c.tab}`;
    mark(ctx, node, "tab", { label, id: `tab-${dash(label)}` });
  },
  code(node, ctx) {
    if (!FIGURE_FENCES.has((node.lang ?? "").toLowerCase())) return;
    const c = counters(ctx as never);
    c.fig += 1;
    const label = `${c.prefix}.${c.fig}`;
    mark(ctx, node, "fig", { label, id: `fig-${dash(label)}` });
  },
});
