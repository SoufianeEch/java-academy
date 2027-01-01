/**
 * The shared figure frame. Diagrams and math visuals used to each build their own header, zoom buttons
 * and caption (different sizes, different styles). Now every figure is the same <figure>:
 *
 *   <figure class="figure figure--{kind}" data-figure>
 *     <figcaption class="figure__head"> title · tools </figcaption>
 *     <div class="figure__canvas"> svg </div>
 *     [controls]  [note]
 *   </figure>
 *
 * The tools (zoom out / in / fit / full screen / export) are rendered here but stay hidden until the
 * figure pack's script runs (`.figure--ready`), so a student without JS never sees dead buttons.
 */
import { frenchTypography } from "./typography";

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

const ICON = {
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  fit: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
};

function toolButton(action: string, label: string, icon: keyof typeof ICON): string {
  return `<button type="button" class="figure__tool" data-figure-action="${action}" aria-label="${label}" title="${label}">` +
    `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[icon]}</svg></button>`;
}

export type FigureInput = {
  kind: string;
  title: string;
  body: string;
  controls?: string;
  note?: string;
  id?: string;
  /** "Figure 2.3.1", shown before the title. */
  label?: string;
  /** Extra hook class an engine's own client code looks for (e.g. ro-visual-block for the lp2d slider). */
  hook?: string;
};

export function figureHtml({ kind, title, label, body, controls, note, id, hook }: FigureInput): string {
  const idAttr = id ? ` id="${escapeHtml(id)}"` : "";
  const tools =
    `<span class="figure__tools" role="group" aria-label="Outils de la figure">` +
    toolButton("zoom-out", "Réduire", "minus") +
    toolButton("zoom-in", "Agrandir", "plus") +
    toolButton("fit", "Ajuster à la largeur", "fit") +
    toolButton("fullscreen", "Plein écran", "expand") +
    toolButton("export", "Télécharger en SVG", "download") +
    `</span>`;
  // One line per part, no blank lines: the Markdown pipeline keeps a single raw HTML block intact.
  return [
    `<figure class="figure figure--${escapeHtml(kind)}${hook ? ` ${escapeHtml(hook)}` : ""}" data-figure${idAttr}>`,
    `<figcaption class="figure__head"><span class="figure__title">${label ? `<span class="caption__label">${escapeHtml(label).replace(" ", "\u00A0")}</span> ` : ""}${escapeHtml(frenchTypography(title))}</span>${tools}</figcaption>`,
    `<div class="figure__canvas" data-figure-canvas tabindex="0">${body.replace(/\n\s*\n/g, "\n")}</div>`,
    controls ? `<div class="figure__controls">${controls.replace(/\n\s*\n/g, "\n")}</div>` : "",
    note ? `<p class="figure__note">${escapeHtml(frenchTypography(note))}</p>` : "",
    `</figure>`,
  ].join("");
}
