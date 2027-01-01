/**
 * Build-time access to the platform's existing rendering engines.
 *
 * The diagram engine (js/core/diagram.js) and the math visuals (js/courses/ro/ro-visuals.js) are pure
 * string renderers published as UMD modules. Loading them here means every static figure ships as plain
 * SVG, with zero client JavaScript, and the old and new sites draw identical figures from one codebase.
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { existsSync } from "node:fs";

const require = createRequire(import.meta.url);
/**
 * Repository root (the folder holding js/core/diagram.js and features/manifest.json). Found by walking up, because
 * this module runs both unbundled (Markdown pipeline) and bundled into Astro's prerender chunk, where its own path
 * is somewhere else.
 */
function findRepo(): string {
  for (const start of [path.dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    let dir = start;
    for (let i = 0; i < 8; i++) {
      if (existsSync(path.join(dir, "js/core/diagram.js")) && existsSync(path.join(dir, "features/manifest.json"))) return dir;
      const up = path.dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  }
  throw new Error("Cannot find the repository root (js/core/diagram.js + features/manifest.json) from site/");
}
export const REPO = findRepo();

type DiagramEngine = { render(source: string): string; parse(source: string): unknown };
type MathVisuals = { render(spec: unknown, fallbackTitle?: string): string };

let diagram: DiagramEngine | undefined;
let visuals: MathVisuals | undefined;

export function diagramEngine(): DiagramEngine {
  diagram ??= require(path.join(REPO, "js/core/diagram.js")) as DiagramEngine;
  return diagram;
}

export function mathVisuals(): MathVisuals {
  visuals ??= require(path.join(REPO, "js/courses/ro/ro-visuals.js")) as MathVisuals;
  return visuals;
}
