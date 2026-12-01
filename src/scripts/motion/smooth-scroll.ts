/**
 * Smooth scrolling for the whole page, and the in-page links that travel
 * through it.
 *
 * Lenis eases the page's scroll and is driven by GSAP's ticker, so Lenis and
 * every ScrollTrigger read the same frame. Without this module the browser's
 * own anchor jump (with `scroll-padding-top` clearing the fixed nav) still
 * works; this only makes the trip smooth and keeps focus where the link points.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/** How far each frame closes the gap to the target scroll: lower is smoother. */
const SCROLL_LERP = 0.09;

/** How long an in-page link's scroll takes, in seconds. */
const LINK_SCROLL_DURATION = 1.2;

/** GSAP's `expo.out`, the brand easing, as Lenis wants it: progress to eased progress. */
const expoOut = (progress: number): number =>
  progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

/**
 * Start smooth scrolling and route same-page anchor links through it.
 *
 * @returns the page's Lenis instance, for motion modules that read its
 *   velocity or pause it
 */
export function startSmoothScroll(): Lenis {
  const lenis = new Lenis({ lerp: SCROLL_LERP });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((seconds) => lenis.raf(seconds * 1000));
  // Lenis keeps its own time; GSAP's catch-up after a stall would make it jump.
  gsap.ticker.lagSmoothing(0);

  document.addEventListener("click", (e) => routeAnchorClick(e, lenis));

  // Web fonts change section heights; measure triggers again once they land.
  void document.fonts.ready.then(() => ScrollTrigger.refresh());

  return lenis;
}

/**
 * Scroll to a same-page link's target through Lenis, below the fixed nav, then
 * record the hash and move focus there, as the browser's own jump would.
 */
function routeAnchorClick(e: MouseEvent, lenis: Lenis): void {
  const isPlainClick =
    e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  if (e.defaultPrevented || !isPlainClick) return;

  const link = (e.target as Element | null)?.closest<HTMLAnchorElement>(
    'a[href*="#"]',
  );
  if (!link) return;
  const url = new URL(link.href);
  if (url.pathname !== location.pathname || url.hash.length < 2) return;
  const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!target) return;

  e.preventDefault();
  lenis.scrollTo(target, {
    offset: -clearanceBeyondScrollPadding(),
    duration: LINK_SCROLL_DURATION,
    easing: expoOut,
  });
  history.pushState(null, "", url.hash);
  focusTarget(target);
}

/**
 * How far below the root's `scroll-padding-top` the fixed nav reaches, in px.
 * Lenis already stops an element scroll short by that padding, so only the
 * rest is added: the target lands just below the nav as measured now, which
 * moves with the safe-area inset, and the CSS value stays the no-JS fallback.
 */
function clearanceBeyondScrollPadding(): number {
  const nav = document.querySelector("[data-ground]");
  if (!nav) return 0;
  const scrollPadding =
    Number.parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop,
    ) || 0;
  return nav.getBoundingClientRect().bottom - scrollPadding;
}

/**
 * Move keyboard and screen-reader focus to the link's target without letting
 * the browser jump there, so the next Tab continues from it. A target that is
 * not focusable is made so with `tabindex="-1"` and marked
 * `data-focus-target`, which `global.css` keeps from drawing a focus ring
 * around a whole section that nobody can operate.
 */
function focusTarget(target: HTMLElement): void {
  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
    target.setAttribute("data-focus-target", "");
  }
  target.focus({ preventScroll: true });
}
