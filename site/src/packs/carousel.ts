/**
 * Carousel pack: drives the shadcn Carousel markup emitted for ```source blocks (official PDF pages).
 * Same engine as components/ui/carousel.tsx (Embla), same behaviour (buttons disabled at the ends, arrow keys).
 * Card row: pages slide horizontally and snap to the centre, neighbours peek at the edges. Caption and counter follow.
 */
import EmblaCarousel from "embla-carousel";

function setup(root: HTMLElement) {
  const viewport = root.querySelector<HTMLElement>('[data-slot="carousel-content"]');
  if (!viewport) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const api = EmblaCarousel(viewport, { align: "center", containScroll: false, duration: reduced ? 10 : 25 });
  const body = root.parentElement!;
  const prev = root.querySelector<HTMLButtonElement>("[data-carousel-previous]");
  const next = root.querySelector<HTMLButtonElement>("[data-carousel-next]");
  const caption = body.querySelector<HTMLElement>("[data-carousel-caption]");
  const count = body.querySelector<HTMLElement>("[data-carousel-count]");
  const slides = api.slideNodes();

  function onSelect() {
    const i = api.selectedScrollSnap();
    slides.forEach((s, k) => {
      s.toggleAttribute("data-selected", k === i);
      s.setAttribute("aria-hidden", String(k !== i));
      s.querySelector("a")?.setAttribute("tabindex", k === i ? "0" : "-1");
    });
    if (prev) prev.disabled = !api.canScrollPrev();
    if (next) next.disabled = !api.canScrollNext();
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
    const text = slides[i]?.dataset.caption ?? "";
    if (caption) caption.textContent = text;
  }

  prev?.addEventListener("click", () => api.scrollPrev());
  next?.addEventListener("click", () => api.scrollNext());
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); api.scrollPrev(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); api.scrollNext(); }
  });
  api.on("select", onSelect).on("reInit", onSelect);
  // A closed <details> has no size: measure again when it opens.
  root.closest("details")?.addEventListener("toggle", () => api.reInit());
  root.dataset.ready = "1";
  onSelect();
}

export function init(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-carousel]:not([data-ready])").forEach(setup);
}
