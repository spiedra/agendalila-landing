/**
 * Keeps the fixed nav legible over every section: the nav takes the ground
 * (`data-ground="dark" | "light"`) of the section passing beneath its pills,
 * read from that section's `data-nav`. The nav's CSS restyles its pills from
 * that attribute; this module only decides which ground it is on. The probe is
 * the pill row's centre line, not the header's, so the phone drawer opening
 * below the pills does not move it.
 *
 * Restyling to the ground is a colour state, not motion, so this runs under
 * `prefers-reduced-motion` too, and depends on neither GSAP nor Lenis: it reads
 * the page's own scroll events, which Lenis still fires as it moves the page.
 */

type Ground = "dark" | "light";

/**
 * Follow the ground beneath the nav's pills as the page scrolls.
 *
 * @param pills - the nav's pill row (`data-site-nav`), inside the element
 *   carrying `data-ground`
 */
export function navTheme(pills: HTMLElement): void {
  const nav = pills.closest<HTMLElement>("[data-ground]");
  if (!nav) return;
  const sections = [...document.querySelectorAll<HTMLElement>("[data-nav]")];
  let frameRequested = false;

  const update = () => {
    frameRequested = false;
    const section = sectionUnder(pills, sections);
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

/** The section crossing the pill row's horizontal centre line, if any. */
function sectionUnder(
  pills: HTMLElement,
  sections: HTMLElement[],
): HTMLElement | undefined {
  const pillsBox = pills.getBoundingClientRect();
  const probe = pillsBox.top + pillsBox.height / 2;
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
