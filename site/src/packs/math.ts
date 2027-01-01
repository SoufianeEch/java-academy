/**
 * Math pack: interactivity of the math figures (today: the lp2d iso-profit slider).
 * The figures are static SVG rendered at build time by js/courses/ro/ro-visuals.js; the same engine file provides
 * the client binding, so the geometry lives in exactly one place. Math figures carry the engine's hook class
 * (ro-visual-block) for that reason.
 */
import "../../../js/courses/ro/ro-visuals.js";

type Engine = { bindInteractive(root: ParentNode): void };

export function init(root: ParentNode = document) {
  (window as unknown as { ROVisuals?: Engine }).ROVisuals?.bindInteractive(root);
}
