/**
 * The page's closing motion, across its last two grounds: the violet glow at
 * the foot of the call to action grows in as that section enters, and the
 * footer's giant wordmark rises out of it, so the page ends on the brand
 * rather than simply running out.
 *
 * Both are scrubbed to scroll. Each element marked `data-motion="closing"`
 * runs this once, and animates whichever of the two parts it holds: the glow
 * lives in `FinalCta.astro`, the wordmark in `Footer.astro`. Without this
 * module both sit at rest, which is the complete layout.
 */
import { gsap } from "gsap";

/** The glow's starting size, as a scale factor of its rest size. */
const GLOW_START_SCALE = 0.6;
/** The glow's starting opacity, before the section enters. */
const GLOW_START_OPACITY = 0.3;
/** The glow's opacity at rest, matching its `opacity-95` class. */
const GLOW_REST_OPACITY = 0.95;
/** How far below rest the wordmark starts, as a percentage of its height. */
const WORDMARK_START_PERCENT = 45;
/** The wordmark's starting size, as a scale factor of its rest size. */
const WORDMARK_START_SCALE = 0.92;

/**
 * Scrub the glow and the wordmark inside one closing element.
 *
 * @param section - an element marked `data-motion="closing"`; its
 *   `[data-closing-glow]` grows in, and its `[data-closing-wordmark]` rises
 *   inside its `[data-closing-frame]`
 */
export function closingMotion(section: HTMLElement): void {
  growGlow(section);
  raiseWordmark(section);
}

/**
 * Grow the glow from small and faint to rest, from the moment the section's
 * top enters the screen until its centre reaches the screen's.
 */
function growGlow(section: HTMLElement): void {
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

/**
 * Raise the wordmark to rest while its frame crosses the screen's bottom edge.
 * The end is clamped to the page's scroll range, so on a page too short to
 * scroll the frame fully into view the wordmark still reaches rest.
 */
function raiseWordmark(section: HTMLElement): void {
  const frame = section.querySelector<HTMLElement>("[data-closing-frame]");
  const wordmark = section.querySelector<HTMLElement>(
    "[data-closing-wordmark]",
  );
  if (!frame || !wordmark) return;

  gsap.fromTo(
    wordmark,
    { yPercent: WORDMARK_START_PERCENT, scale: WORDMARK_START_SCALE },
    {
      yPercent: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: frame,
        start: "top bottom",
        end: "clamp(bottom bottom)",
        scrub: true,
      },
    },
  );
}
