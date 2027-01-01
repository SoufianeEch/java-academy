/**
 * Pack loader. The page lists the packs its content uses in <main data-packs="figure math">; each one is a
 * separate chunk fetched on demand, so a topic without figures ships no figure code.
 * Adding a pack = one line here + its module in src/packs/ + its name in the block registry.
 */
const LOADERS: Record<string, () => Promise<{ init(root?: ParentNode): void }>> = {
  figure: () => import("../packs/figure"),
  math: () => import("../packs/math"),
  selfcheck: () => import("../packs/selfcheck"),
  carousel: () => import("../packs/carousel"),
};

export function loadPacks(root: HTMLElement) {
  const names = (root.dataset.packs || "").split(/\s+/).filter(Boolean);
  for (const name of names) {
    const load = LOADERS[name];
    if (!load) continue; // "core" and unknown packs have no client code
    load()
      .then((m) => m.init(root))
      .catch((err) => console.error(`[packs] ${name} failed to load`, err));
  }
}
