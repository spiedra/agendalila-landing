/**
 * Keeps the fixed nav legible over every section: the nav takes the ground
 * (`data-ground="dark" | "light"`) of the section passing beneath it, read from
 * that section's `data-nav`. The nav's CSS restyles its pills from that
 * attribute; this module only decides which ground it is on.
 *
 * Restyling to the ground is a colour state, not motion, so this runs under
 * `prefers-reduced-motion` too, and depends on neither GSAP nor Lenis: it reads
 * the page's own scroll events, which Lenis still fires as it moves the page.
 */

type Ground = "dark" | "light";

/**
 * Follow the ground beneath the nav as the page scrolls.
 *
 * @param nav - the fixed nav, carrying `data-ground`
 */
export function navTheme(nav: HTMLElement): void {
  const sections = [...document.querySelectorAll<HTMLElement>("[data-nav]")];
  let frameRequested = false;

  const update = () => {
    frameRequested = false;
    const section = sectionUnder(nav, sections);
    if (section) setGround(nav, groundOf(section));
  };
  const requestUpdate = () => {
    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  update();
}

/** The section crossing the nav's horizontal centre line, if any. */
function sectionUnder(
  nav: HTMLElement,
  sections: HTMLElement[],
): HTMLElement | undefined {
  const navBox = nav.getBoundingClientRect();
  const probe = navBox.top + navBox.height / 2;
  return sections.find((section) => {
    const box = section.getBoundingClientRect();
    return box.top <= probe && box.bottom > probe;
  });
}

function groundOf(section: HTMLElement): Ground {
  return section.dataset.nav === "light" ? "light" : "dark";
}

function setGround(nav: HTMLElement, ground: Ground): void {
  nav.dataset.ground = ground;
}
