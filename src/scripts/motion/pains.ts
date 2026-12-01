/**
 * The pain cards' motion: their block pins to the screen while the cards slide
 * up one by one and stack on the first, like cards dealt onto a counter. Each
 * card already in the stack shrinks back and dims a little more for every card
 * laid over it.
 *
 * Without this module the cards sit in their static layout (`Problem.astro`),
 * upright and side by side. This module alone switches the block to its
 * stacked layout, by marking it `data-stacked`, and only on a screen tall
 * enough for it (`STACK_ROOM`). On a shorter one (a phone on its side) the
 * stack, centred in the screen, would rise under the fixed nav, so the cards
 * keep their static layout.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * The screens the stack fits: the tallest card (about 355px, tilt included)
 * centred in the screen with its top clear of the nav's 72px and about 30px to
 * spare. Measured against the copy in `src/data/problems.ts`: pin at a short
 * height, read the first card's top against the nav's bottom; longer copy
 * needs this raised.
 */
const STACK_ROOM = "(min-height: 560px)";
/** How long the block stays pinned, as ScrollTrigger's end: two screens of scroll. */
const PIN_LENGTH = "+=200%";
/** Each card's tilt in the stack, in degrees, in card order. */
const CARD_ROTATIONS = [-6, 4, -2];
/** Where a card waits below the frame before sliding in, in % of its height. */
const OFFSCREEN_Y_PERCENT = 140;
/** How far each card rests below the one before it, in % of its height. */
const STACK_STEP_Y_PERCENT = 4;
/** How much a card shrinks for each card laid over it, as a scale fraction. */
const SCALE_STEP = 0.05;
/** How much a card dims for each card laid over it, as an opacity fraction. */
const DIM_STEP = 0.15;
/** Seconds the scrub takes to catch up with the scroll, which smooths it. */
const SCRUB_SMOOTHING = 1;

/**
 * On a screen with room for it (`STACK_ROOM`), lay the cards in a stack and
 * pin the block while scrolling deals cards two and three onto the first. A
 * resize across that line either way switches between the stack and the
 * static layout: `gsap.matchMedia` reverts the GSAP side, and the cleanup
 * removes the mark.
 *
 * @param block - the element marked `data-motion="pains"`, whose children are
 *   the cards
 */
export function stackPains(block: HTMLElement): void {
  const cards = gsap.utils.toArray<HTMLElement>(block.children);
  if (cards.length < 2) return;

  gsap.matchMedia().add(STACK_ROOM, () => {
    dealCards(block, cards);
    // Re-made after a resize, this pin is the newest trigger; measure the
    // triggers below it after it, in page order.
    ScrollTrigger.sort();
    return () => {
      delete block.dataset.stacked;
    };
  });
}

/** Stack the cards and scrub their dealing to a pin of the block. */
function dealCards(block: HTMLElement, cards: HTMLElement[]): void {
  block.dataset.stacked = "";
  gsap.set(cards, {
    yPercent: (i: number) => (i === 0 ? 0 : OFFSCREEN_Y_PERCENT),
    rotation: (i: number) => CARD_ROTATIONS[i] ?? 0,
  });

  const stack = gsap.timeline({
    scrollTrigger: {
      trigger: block,
      start: "top top",
      end: PIN_LENGTH,
      pin: true,
      scrub: SCRUB_SMOOTHING,
    },
  });
  cards.slice(1).forEach((card, i) => {
    const cardsBelow = cards.slice(0, i + 1);
    const depth = (k: number): number => i + 1 - k;
    stack
      .to(card, {
        yPercent: (i + 1) * STACK_STEP_Y_PERCENT,
        ease: "expo.out",
      })
      .to(
        cardsBelow,
        {
          scale: (k: number) => 1 - depth(k) * SCALE_STEP,
          opacity: (k: number) => 1 - depth(k) * DIM_STEP,
        },
        "<",
      );
  });
}
