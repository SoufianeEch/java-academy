/**
 * Figure pack: zoom, fit, full screen, SVG export and the "this scrolls" hint for every [data-figure].
 * Loaded only on pages that contain a figure (see site/src/scripts/packs.ts).
 */
const STEP = 0.2;
const MIN = 0.5;
const MAX = 3;

function svgOf(fig: HTMLElement): SVGSVGElement | null {
  return fig.querySelector<SVGSVGElement>(".figure__canvas > svg");
}

function naturalWidth(svg: SVGSVGElement): number {
  const vb = svg.viewBox?.baseVal;
  return vb && vb.width ? vb.width : svg.getBoundingClientRect().width;
}

function setScale(fig: HTMLElement, scale: number) {
  const svg = svgOf(fig);
  if (!svg) return;
  const s = Math.min(MAX, Math.max(MIN, scale));
  fig.dataset.scale = String(s);
  svg.style.width = `${Math.round(naturalWidth(svg) * s)}px`;
  svg.style.maxWidth = "none";
  updateOverflow(fig);
}

function fit(fig: HTMLElement) {
  const svg = svgOf(fig);
  if (!svg) return;
  delete fig.dataset.scale;
  svg.style.width = "";
  svg.style.maxWidth = "";
  updateOverflow(fig);
}

function updateOverflow(fig: HTMLElement) {
  const canvas = fig.querySelector<HTMLElement>("[data-figure-canvas]");
  if (!canvas) return;
  const overflowing = canvas.scrollWidth > canvas.clientWidth + 2;
  canvas.toggleAttribute("data-overflowing", overflowing);
  canvas.toggleAttribute("data-scroll-end", canvas.scrollLeft + canvas.clientWidth >= canvas.scrollWidth - 2);
}

const INLINE_PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font-family", "font-size", "font-weight", "color"];

/** Serializes the SVG with computed styles inlined, so the file looks the same outside the page. */
function exportSvg(fig: HTMLElement) {
  const svg = svgOf(fig);
  if (!svg) return;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const src = svg.querySelectorAll<SVGElement>("*");
  const dst = clone.querySelectorAll<SVGElement>("*");
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const style = INLINE_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(";");
    dst[i].setAttribute("style", style);
  });
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.style.background = getComputedStyle(fig).backgroundColor;
  const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" });
  const a = document.createElement("a");
  const title = fig.querySelector(".figure__title")?.textContent?.trim() || "figure";
  a.download = `${title.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "figure"}.svg`;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function act(fig: HTMLElement, action: string) {
  const scale = Number(fig.dataset.scale || 1);
  if (action === "zoom-in") setScale(fig, scale + STEP);
  else if (action === "zoom-out") setScale(fig, scale - STEP);
  else if (action === "fit") fit(fig);
  else if (action === "fullscreen") {
    if (document.fullscreenElement === fig) void document.exitFullscreen();
    else void fig.requestFullscreen?.();
  } else if (action === "export") exportSvg(fig);
}

export function init(root: ParentNode = document) {
  const figures = root.querySelectorAll<HTMLElement>("[data-figure]");
  figures.forEach((fig) => {
    if (fig.classList.contains("figure--ready")) return;
    fig.classList.add("figure--ready");
    if (!document.fullscreenEnabled) fig.querySelector('[data-figure-action="fullscreen"]')?.remove();
    fig.addEventListener("click", (ev) => {
      const btn = (ev.target as Element).closest<HTMLElement>("[data-figure-action]");
      if (btn) act(fig, btn.dataset.figureAction as string);
    });
    fig.querySelector("[data-figure-canvas]")?.addEventListener("scroll", () => updateOverflow(fig), { passive: true });
    updateOverflow(fig);
  });
  const ro = new ResizeObserver(() => figures.forEach(updateOverflow));
  figures.forEach((f) => ro.observe(f));
}
