/**
 * The rubros strip's motion: the track of business types slides left in an
 * endless loop, and runs faster while the page is scrolling, settling back to
 * its resting pace when scrolling stops.
 *
 * The loop is seamless because `RubrosMarquee.astro` renders the track as two
 * identical halves: sliding by exactly one half lands on a frame identical to
 * the first, where the loop restarts. The loop pauses while the strip is off
 * screen, so it costs nothing out of sight. Without this module the strip is
 * still, and fully readable.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

/** Seconds for one full loop at the resting pace. */
const LOOP_SECONDS = 22;
/** The fastest the loop runs while scrolling, as a multiple of its pace. */
const MAX_TIME_SCALE = 5;
/** Scroll velocity (Lenis units) that adds one times the resting pace. */
const VELOCITY_PER_STEP = 6;
/** Seconds the pace takes to follow a change in scroll velocity. */
const PACE_EASE_SECONDS = 0.3;

/**
 * Loop the strip's track, with its pace following the page's scroll velocity.
 *
 * @param lenis - the page's smooth scroll, whose velocity sets the pace
 */
export function marqueeMotion(lenis: Lenis): void {
  const strip = document.querySelector('[data-motion="marquee"]');
  const track = strip?.querySelector("[data-track]");
  if (!strip || !track) return;

  const loop = gsap.to(track, {
    xPercent: -50,
    duration: LOOP_SECONDS,
    ease: "none",
    repeat: -1,
  });
  const onScreen = ScrollTrigger.create({
    trigger: strip,
    start: "top bottom",
    end: "bottom top",
    onToggle: ({ isActive }) => (isActive ? loop.resume() : loop.pause()),
  });
  // onToggle fires only on a change; a strip that starts off screen starts paused.
  if (!onScreen.isActive) loop.pause();

  lenis.on("scroll", ({ velocity }: Lenis) => {
    const boost = Math.abs(velocity) / VELOCITY_PER_STEP;
    gsap.to(loop, {
      timeScale: Math.min(1 + boost, MAX_TIME_SCALE),
      duration: PACE_EASE_SECONDS,
      overwrite: true,
    });
  });
}
