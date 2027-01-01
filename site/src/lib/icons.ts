/**
 * Remix Icon (Apache-2.0), read from the `remixicon` package at build time: every icon ships as inline SVG, no icon
 * font and no client JavaScript. One helper for the Astro templates (<Icon name="…"/>) and the Markdown pipeline.
 * Names are Remix names without the "ri-" prefix, e.g. "lightbulb-line". Unknown names fail the build.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
let index: Map<string, string> | undefined;

function iconIndex(): Map<string, string> {
  if (index) return index;
  const root = path.join(path.dirname(require.resolve("remixicon/package.json")), "icons");
  index = new Map();
  for (const group of readdirSync(root)) {
    for (const file of readdirSync(path.join(root, group))) if (file.endsWith(".svg")) index.set(file.slice(0, -4), path.join(root, group, file));
  }
  return index;
}

const cache = new Map<string, string>();

export function iconSvg(name: string, className = "icon"): string {
  const key = `${name}|${className}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const file = iconIndex().get(name);
  if (!file) throw new Error(`Unknown Remix icon "${name}" (see node_modules/remixicon/icons)`);
  const svg = readFileSync(file, "utf8")
    .replace(/<svg /, `<svg class="${className}" aria-hidden="true" focusable="false" `)
    .replace(/ fill="currentColor"/, "")
    .replace(/<svg([^>]*)>/, (m, attrs: string) => (attrs.includes("fill=") ? m : `<svg${attrs} fill="currentColor">`));
  cache.set(key, svg);
  return svg;
}
