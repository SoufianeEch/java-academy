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
import { iconSvg } from "../lib/icons";

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

function toolButton(action: string, label: string, icon: string): string {
  return `<button type="button" class="figure__tool" data-figure-action="${action}" aria-label="${label}" title="${label}">${iconSvg(icon)}</button>`;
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
    toolButton("zoom-out", "Réduire", "zoom-out-line") +
    toolButton("zoom-in", "Agrandir", "zoom-in-line") +
    toolButton("fit", "Ajuster à la largeur", "collapse-diagonal-line") +
    toolButton("fullscreen", "Plein écran", "fullscreen-line") +
    toolButton("export", "Télécharger en SVG", "download-2-line") +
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
