/**
 * The hero's motion: its entry once the page is uncovered, and its exit
 * scrubbed to scroll.
 *
 * Entry: the headline's lines rise in turn out of their own clipped boxes,
 * then the label, lede, calls to action and access note fade up, the phone
 * rises and straightens, the squiggle and the badge grow in, and last the
 * new-booking notification drops onto the phone's screen.
 *
 * Exit: as the hero scrolls away, the phone drifts up faster than the page and
 * the violet glow swells.
 *
 * The hero is complete without this module: it alone hides anything, and only
 * when it runs, which the motion entry point skips under reduced motion. When
 * the bundle runs too late to replay a hero the visitor has already seen, the
 * entry point starts only the exit (`heroScrollMotion`). The hooks are the
 * `data-hero-*` attributes in `Hero.astro`.
 */
import { gsap } from "gsap";

/** How far the phone drifts up across the hero's exit, in % of its height. */
const PHONE_DRIFT_PERCENT = -18;
/** How much the glow grows across the hero's exit, as a scale factor. */
const GLOW_SWELL = 1.35;

/**
 * Hide the hero's parts at once, play their entry when `intro` resolves, and
 * scrub the exit to scroll.
 *
 * The start state is set before awaiting, while the intro's cover still hides
 * the hero, so the painted hero never shows between the intro's columns.
 *
 * @param intro - resolves when the intro has uncovered enough of the page for
 *   the hero to enter; already resolved when no intro plays
 */
export function heroMotion(intro: Promise<void>): void {
  const section = heroSection();
  if (!section) return;

  const parts = {
    lines: section.querySelectorAll("[data-hero-line]"),
    copy: section.querySelectorAll("[data-hero-in]"),
    phone: section.querySelector("[data-hero-phone]"),
    squiggle: section.querySelector("[data-hero-squiggle]"),
    badge: section.querySelector("[data-hero-badge]"),
    toast: section.querySelector("[data-hero-toast]"),
  };

  gsap.set(parts.lines, { yPercent: 110 });
  gsap.set(parts.copy, { y: 24, opacity: 0 });
  gsap.set(parts.phone, { y: 90, rotation: 4, opacity: 0 });
  gsap.set(parts.squiggle, { scale: 0.6, opacity: 0 });
  gsap.set(parts.badge, { scale: 0, rotation: -90 });
  gsap.set(parts.toast, { y: -60, opacity: 0 });

  void intro.then(() => {
    gsap
      .timeline({ defaults: { ease: "expo.out" } })
      .to(parts.lines, { yPercent: 0, duration: 1.2, stagger: 0.09 })
      .to(parts.copy, { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, "<0.25")
      .to(parts.phone, { y: 0, rotation: 0, opacity: 1, duration: 1.4 }, "<")
      .to(parts.squiggle, { scale: 1, opacity: 1, duration: 1.4 }, "<0.1")
      .to(parts.badge, { scale: 1, rotation: 0, duration: 1.2 }, "<0.3")
      .to(parts.toast, { y: 0, opacity: 1, duration: 0.9 }, "+=0.2");
  });

  scrubExit(section);
}

/**
 * Scrub only the hero's exit to scroll, leaving the painted hero as it is: for
 * a bundle that runs after the visitor has already seen the hero.
 */
export function heroScrollMotion(): void {
  const section = heroSection();
  if (section) scrubExit(section);
}

function heroSection(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-motion="hero"]');
}

/** Drift the phone up and swell the glow as the hero scrolls out of view. */
function scrubExit(section: HTMLElement): void {
  const scrollTrigger = {
    trigger: section,
    start: "top top",
    end: "bottom top",
    scrub: true,
  };
  gsap.to(section.querySelector("[data-hero-stage]"), {
    yPercent: PHONE_DRIFT_PERCENT,
    ease: "none",
    scrollTrigger,
  });
  gsap.to(section.querySelector("[data-hero-glow]"), {
    scale: GLOW_SWELL,
    ease: "none",
    scrollTrigger,
  });
}
