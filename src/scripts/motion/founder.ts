/**
 * The founder story's motion: the founder's photo drifts inside its frame as
 * the section scrolls past, so the portrait feels set behind a window rather
 * than printed on the page.
 *
 * Without this module the photo sits still at the top of its frame, which is
 * the complete layout (`FounderStory.astro`); the image is taller than its
 * frame so the drift never reveals an empty edge.
 */
import { gsap } from "gsap";

/** How far, as a percentage of the image's height, the photo starts above rest. */
const DRIFT_START_PERCENT = -10;

/**
 * Scrub the section's photo from `DRIFT_START_PERCENT` to rest across the
 * section's whole pass through the screen.
 *
 * @param section - the founder section; its `[data-founder-photo]` image drifts
 */
export function founderParallax(section: HTMLElement): void {
  const photo = section.querySelector<HTMLElement>("[data-founder-photo]");
  if (!photo) return;

  gsap.fromTo(
    photo,
    { yPercent: DRIFT_START_PERCENT },
    {
      yPercent: 0,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
}
