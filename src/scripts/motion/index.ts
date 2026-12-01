/**
 * The page-wide motion entry point: the one place GSAP, ScrollTrigger and Lenis
 * are started, and the one place each section's motion module is switched on.
 *
 * Motion only enhances a page that is already complete. Under
 * `prefers-reduced-motion: reduce` no motion starts and every section stays in
 * its static, readable layout; only the nav still follows the ground beneath
 * it, a colour change. If this bundle never loads, the nav keeps its dark look.
 *
 * A section opts into motion with a `data-motion="<name>"` attribute on the
 * element its module animates. A module joins by one import and one entry in
 * `SECTION_MODULES`, and runs only on pages where its element exists. The
 * reasoning behind the libraries is ADR 0001
 * (`docs/adr/0001-rebrand-and-scroll-motion.md`).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { startSmoothScroll } from "./smooth-scroll";
import { navTheme } from "./nav-theme";

/** The `data-motion` names a section can carry, one per motion module. */
export type MotionName =
  | "hero"
  | "marquee"
  | "fill"
  | "pains"
  | "story"
  | "founder"
  | "closing";

/**
 * A section's motion module. It receives the page's Lenis instance, for the
 * modules that follow scroll velocity or pause scrolling.
 */
type SectionModule = (lenis: Lenis) => void;

/** Each section's motion module, in page order, keyed by its `data-motion`. */
const SECTION_MODULES: ReadonlyArray<readonly [MotionName, SectionModule]> = [];

/**
 * Start the page's motion, once, from the document shell. Under reduced motion
 * only the nav's ground switching runs, since it changes colour, not position.
 */
export function initMotion(): void {
  const nav = document.querySelector<HTMLElement>("[data-ground]");
  if (nav) navTheme(nav);

  if (prefersReducedMotion()) return;

  gsap.registerPlugin(ScrollTrigger);
  const lenis = startSmoothScroll();

  for (const [name, start] of SECTION_MODULES) {
    if (hasMotion(name)) start(lenis);
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hasMotion(name: MotionName): boolean {
  return document.querySelector(`[data-motion="${name}"]`) !== null;
}
