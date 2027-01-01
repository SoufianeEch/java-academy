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

const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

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
