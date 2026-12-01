/**
 * The closing section's motion: the violet glow at the foot of the call to
 * action grows in as the section enters, so the page's last ground warms up
 * rather than arriving lit.
 *
 * Without this module the glow sits at its full size and strength, which is
 * the complete layout (`FinalCta.astro`).
 */
import { gsap } from "gsap";

/** The glow's starting size, as a scale factor of its rest size. */
const GLOW_START_SCALE = 0.6;
/** The glow's starting opacity, before the section enters. */
const GLOW_START_OPACITY = 0.3;
/** The glow's opacity at rest, matching its `opacity-95` class. */
const GLOW_REST_OPACITY = 0.95;

/**
 * Scrub the section's glow from small and faint to rest, from the moment the
 * section's top enters the screen until its centre reaches the screen's.
 *
 * @param section - an element marked `data-motion="closing"`; its
 *   `[data-closing-glow]` grows in
 */
export function closingMotion(section: HTMLElement): void {
  const glow = section.querySelector<HTMLElement>("[data-closing-glow]");
  if (!glow) return;

  gsap.fromTo(
    glow,
    { scale: GLOW_START_SCALE, opacity: GLOW_START_OPACITY },
    {
      scale: 1,
      opacity: GLOW_REST_OPACITY,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "center center",
        scrub: true,
      },
    },
  );
}
