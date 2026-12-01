/**
 * The page-wide motion entry point: the one place GSAP, ScrollTrigger and Lenis
 * are started, and the one place each section's motion module is switched on.
 *
 * Motion only enhances a page that is already complete. Under
 * `prefers-reduced-motion: reduce` no motion starts, the logo intro included,
 * and every section stays in its static, readable layout; only the nav still
 * follows the ground beneath it, a colour change. If this bundle never loads,
 * the nav keeps its dark look.
 *
 * A section opts into motion with a `data-motion="<name>"` attribute on the
 * element its module animates. A module joins by one import and one entry in
 * `SECTION_MODULES`, and runs only on pages where its element exists. A name
 * may mark several elements (`fill` marks every filling headline): an entry
 * that animates one element at a time runs once per match, through
 * `motionElements`. The reasoning behind the libraries is ADR 0002
 * (`docs/adr/0002-rebrand-and-scroll-motion.md`).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { startSmoothScroll } from "./smooth-scroll";
import { navTheme } from "./nav-theme";
import { playIntro, skipIntro } from "./intro";
import { heroMotion, heroScrollMotion } from "./hero";
import { marqueeMotion } from "./marquee";
import { fillText } from "./fill-text";
import { stackPains } from "./pains";
import { productStory } from "./story";
import { founderParallax } from "./founder";
import { closingMotion } from "./closing";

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
 * How long after navigation started this bundle may run and still play the
 * page's entrance (the intro and the hero's entry), in ms. Past it the visitor
 * has been looking at the painted hero, or at the intro's plain cover, long
 * enough that hiding the hero to replay it, or starting the intro late, would
 * read as a glitch; the page is uncovered as it stands instead. Below the head
 * script's 3 s failsafe, and above the bundle's usual start (about 0.2 s in
 * Chromium, 1.3 to 1.6 s in a slow WebKit build).
 */
const LATE_START_MS = 1500;

/** What every section's motion module starts from. */
interface MotionStart {
  /** The page's smooth scroll, for modules that follow its velocity or pause it. */
  lenis: Lenis;
  /**
   * The intro's promise (`playIntro`): an entry animation that plays on load
   * awaits it, so it starts as the intro uncovers the page rather than behind
   * it. Already resolved on any visit without an intro.
   */
  intro: Promise<void>;
  /** Whether this bundle ran after `LATE_START_MS`: no entry animation plays. */
  startedLate: boolean;
}

/** A section's motion module. */
type SectionModule = (start: MotionStart) => void;

/** Each section's motion module, in page order, keyed by its `data-motion`. */
const SECTION_MODULES: ReadonlyArray<readonly [MotionName, SectionModule]> = [
  [
    "hero",
    ({ intro, startedLate }) =>
      startedLate ? heroScrollMotion() : heroMotion(intro),
  ],
  ["marquee", ({ lenis }) => marqueeMotion(lenis)],
  ["fill", () => motionElements("fill").forEach((el) => fillText(el))],
  ["pains", () => motionElements("pains").forEach((el) => stackPains(el))],
  [
    "story",
    ({ lenis }) =>
      motionElements("story").forEach((el) => productStory(el, lenis)),
  ],
  [
    "founder",
    () => motionElements("founder").forEach((el) => founderParallax(el)),
  ],
  [
    "closing",
    () => motionElements("closing").forEach((el) => closingMotion(el)),
  ],
];

/**
 * Start the page's motion, once, from the document shell. Under reduced motion
 * only the nav's ground switching runs, since it changes colour, not position.
 */
export function initMotion(): void {
  const nav = document.querySelector<HTMLElement>("[data-site-nav]");
  if (nav) navTheme(nav);

  if (prefersReducedMotion()) return;

  gsap.registerPlugin(ScrollTrigger);
  const lenis = startSmoothScroll();
  const startedLate = performance.now() > LATE_START_MS;
  // Started before the sections, so its overlay replaces the head script's
  // cover before any section sets up its own start state.
  const intro = startedLate ? skipIntro() : playIntro(lenis);

  for (const [name, start] of SECTION_MODULES) {
    if (hasMotion(name)) start({ lenis, intro, startedLate });
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hasMotion(name: MotionName): boolean {
  return document.querySelector(`[data-motion="${name}"]`) !== null;
}

/** Every element marked with this motion name, in document order. */
function motionElements(name: MotionName): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-motion="${name}"]`)];
}
