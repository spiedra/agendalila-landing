/**
 * The logo intro on a visitor's first look at the home page: a navy screen on
 * which the isotipo grows, the wordmark unfolds left to right, and five navy
 * columns lift away in steps to reveal the hero.
 *
 * The intro is staged before this module ever loads. An inline script in
 * `BaseLayout.astro`'s `<head>` decides, before first paint, whether it plays:
 * only on `/`, only when reduced motion is off, and only once per browser
 * session (the `sessionStorage` key `al-intro`). When it plays, that script
 * puts the class `intro-pending` on `<html>`, which `global.css` turns into a
 * plain navy cover, and arms a 3 s failsafe that removes the class, so a
 * bundle that never arrives cannot leave the page covered.
 *
 * This module swaps that cover for the animated overlay (built from the
 * `<template id="intro-mark">` the layout renders on the home page, plus a
 * clone of the nav's wordmark, so the large SVG is not shipped twice) and
 * removes the class in the same frame, so nothing paints in between. When the
 * class is already gone the intro is not wanted, or the failsafe has already
 * shown the page; the overlay is then never built, so a late bundle cannot
 * drop a navy screen over a painted hero.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

/** The class the `<head>` script sets on `<html>` while the intro is due. */
const PENDING_CLASS = "intro-pending";

/** Delay between each column's lift, in seconds: the "steps" of the reveal. */
const COLUMN_STAGGER = 0.06;

/**
 * Play the intro if the page is waiting for it, with scrolling paused while it
 * covers the page.
 *
 * The returned promise is the contract for the hero's entry animation: await
 * it, then play. It resolves at once when there is no intro to play (a later
 * visit this session, another page, reduced motion, or the failsafe already
 * uncovered the page). When the intro plays, it resolves as the columns are
 * halfway up, so the hero's entry overlaps their exit as one move; the
 * overlay is removed and scrolling restarts when the columns are gone. A hero
 * module that hides its elements before awaiting should set that start state
 * synchronously, while the overlay still covers it.
 *
 * @param lenis - the page's smooth scroll, stopped for the intro's length
 * @returns a promise that resolves when the hero may start its entry
 */
export function playIntro(lenis: Lenis): Promise<void> {
  const root = document.documentElement;
  if (!root.classList.contains(PENDING_CLASS)) return Promise.resolve();

  const overlay = buildOverlay();
  if (!overlay) {
    root.classList.remove(PENDING_CLASS);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const { element, columns, mark, isotipo, wordmark } = overlay;

    lenis.stop();
    const timeline = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: () => {
        element.remove();
        lenis.start();
        // The pins were measured while the stopped scroll clipped the root,
        // so the viewport may have changed width since (a classic scrollbar
        // returning); measured stale, a pin spacer overflows sideways.
        ScrollTrigger.refresh();
        // Already settled by the cue below; this guarantees it settles.
        resolve();
      },
    });

    timeline
      .from(isotipo, { scale: 0.4, opacity: 0, duration: 0.6 })
      .to(isotipo, { opacity: 0, duration: 0.3 })
      .to(wordmark, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8 }, "-=0.15")
      .addLabel("lift")
      .to(mark, { yPercent: -40, opacity: 0, duration: 0.6 }, "lift")
      .to(
        columns,
        {
          yPercent: -100,
          duration: 0.8,
          ease: "expo.inOut",
          stagger: COLUMN_STAGGER,
        },
        "lift",
      )
      .call(resolve, [], "lift+=0.5");

    // The overlay is in the DOM with its start state set, all synchronously,
    // so no frame paints between the cover going and the overlay arriving.
    root.classList.remove(PENDING_CLASS);
  });
}

/**
 * Uncover the page without playing the intro, for a bundle that arrived too
 * late for it: the head script's cover goes at once, rather than at its
 * failsafe.
 *
 * @returns an already resolved promise, the same contract as `playIntro`'s
 */
export function skipIntro(): Promise<void> {
  document.documentElement.classList.remove(PENDING_CLASS);
  return Promise.resolve();
}

/** The overlay's parts, as the timeline animates them. */
interface Overlay {
  element: HTMLElement;
  columns: HTMLElement[];
  mark: HTMLElement;
  isotipo: HTMLElement;
  wordmark: HTMLElement;
}

/**
 * Build the overlay from the layout's template and the nav's wordmark, and
 * append it to `<body>`, the wordmark clipped away. Returns `undefined` when either
 * is missing, so the caller can uncover the page instead.
 */
function buildOverlay(): Overlay | undefined {
  const template = document.querySelector<HTMLTemplateElement>("#intro-mark");
  const navWordmark = document.querySelector("[data-site-nav] svg");
  if (!template || !navWordmark) return undefined;

  const element = template.content.firstElementChild?.cloneNode(true);
  if (!(element instanceof HTMLElement)) return undefined;

  const part = (name: string): HTMLElement | null =>
    element.querySelector<HTMLElement>(`[data-intro-part="${name}"]`);
  const mark = part("mark");
  const isotipo = part("isotipo");
  const wordmark = part("wordmark");
  if (!mark || !isotipo || !wordmark) return undefined;

  wordmark.append(navWordmark.cloneNode(true));
  gsap.set(wordmark, { clipPath: "inset(0% 100% 0% 0%)" });
  document.body.append(element);

  return {
    element,
    columns: [
      ...element.querySelectorAll<HTMLElement>('[data-intro-part="column"]'),
    ],
    mark,
    isotipo,
    wordmark,
  };
}
