/**
 * Moves items between two lists with a "flight": each item in `to` that has a twin in `from`
 * (matched by `data-pair`) is cloned onto a fixed layer and animated from the twin's position
 * to its own. The real item stays hidden until its clone lands. Clones live on <body>, so they
 * are not clipped by scrolling containers such as the drawer.
 *
 * Returns a cleanup that cancels flights still in the air.
 */
const EASE = "cubic-bezier(0.22, 0.9, 0.24, 1)";
const DURATION = 520;
const STAGGER = 35;
const MAX_STAGGER = 280;

export function flyItems(from: HTMLElement | null, to: HTMLElement | null): () => void {
  if (!from || !to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  const sources = new Map<string, DOMRect>();
  from.querySelectorAll<HTMLElement>("[data-pair]").forEach((el) => {
    sources.set(el.dataset.pair!, el.getBoundingClientRect());
  });

  const box = to.getBoundingClientRect();
  const viewHeight = window.innerHeight;
  const animations: Animation[] = [];

  to.querySelectorAll<HTMLElement>("[data-pair]").forEach((dst) => {
    const src = sources.get(dst.dataset.pair!);
    if (!src) return;
    const d = dst.getBoundingClientRect();
    // Skip items the user cannot see land: scrolled out of their list or off screen.
    const clipped = d.right < box.left || d.left > box.right || d.bottom < box.top || d.top > box.bottom;
    if (clipped || d.bottom < 0 || d.top > viewHeight) return;

    // Items far off screen start just past the edge instead of flying across the whole page.
    const startTop = Math.min(Math.max(src.top, -d.height), viewHeight);
    const dx = src.left - d.left;
    const dy = startTop - d.top;

    const clone = dst.cloneNode(true) as HTMLElement;
    clone.removeAttribute("data-pair");
    clone.setAttribute("aria-hidden", "true");
    clone.inert = true;
    clone.className = `${clone.className} flight-clone`.trim();
    Object.assign(clone.style, {
      left: `${d.left}px`,
      top: `${d.top}px`,
      width: `${d.width}px`,
      height: `${d.height}px`,
      transform: "",
      transition: "none",
    });
    document.body.appendChild(clone);
    dst.style.visibility = "hidden";

    const animation = clone.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.94)`, opacity: 0.55 },
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
      ],
      { duration: DURATION, delay: Math.min(animations.length * STAGGER, MAX_STAGGER), easing: EASE, fill: "both" },
    );
    const land = () => {
      clone.remove();
      dst.style.visibility = "";
    };
    animation.onfinish = land;
    animation.oncancel = land;
    animations.push(animation);
  });

  return () => animations.forEach((a) => a.cancel());
}
