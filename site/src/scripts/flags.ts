/**
 * Feature flags from the admin console, applied generically: any element with data-feature="<id>" is hidden
 * when that flag is off. The old pages needed one hand-written `if` per flag in env.js; here a block only has
 * to declare its `feature` in the registry (site/src/pipeline/blocks.ts).
 */
import { platformConfig } from "./api";

export async function applyFlags(root: ParentNode = document): Promise<void> {
  const cfg = await platformConfig();
  const flags = cfg?.flags ?? {};
  root.querySelectorAll<HTMLElement>("[data-feature]").forEach((el) => {
    el.hidden = flags[el.dataset.feature as string] === false;
  });
}
