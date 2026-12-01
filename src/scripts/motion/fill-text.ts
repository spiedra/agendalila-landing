/**
 * The filling headline: a heading's words go from faint to full ink, one after
 * another, as the heading scrolls up through the screen, so it reads as if it
 * were being written while the visitor reads it.
 *
 * The HTML keeps the heading as plain text at full ink; the word spans exist
 * only once this runs, which the motion entry point skips under reduced
 * motion. Any element marked `data-motion="fill"` gets it.
 */
import { gsap } from "gsap";

/** A word's opacity before the scroll reaches it: faint, still legible. */
const FAINT_OPACITY = 0.14;
/** Seconds of the scrub between one word starting and the next. */
const WORD_STAGGER = 0.1;

/**
 * Split the element's text into one span per word and scrub each word from
 * faint to full ink, from the element's top at 80% of the screen to its bottom
 * at 45%.
 *
 * The element is flattened to its text, so it must hold text only. Its full
 * text becomes its `aria-label`, so assistive technology reads the heading as
 * one phrase rather than word by word.
 *
 * @param el - the element whose text fills
 */
export function fillText(el: HTMLElement): void {
  const words = (el.textContent ?? "").trim().split(/\s+/);
  el.setAttribute("aria-label", words.join(" "));
  el.replaceChildren(...words.flatMap((word, i) => wordNodes(word, i)));

  gsap.fromTo(
    el.querySelectorAll("[data-word]"),
    { opacity: FAINT_OPACITY },
    {
      opacity: 1,
      stagger: WORD_STAGGER,
      ease: "none",
      scrollTrigger: {
        trigger: el,
        start: "top 80%",
        end: "bottom 45%",
        scrub: true,
      },
    },
  );
}

/** A word's span, preceded by a space for every word but the first, so lines still break between words. */
function wordNodes(word: string, i: number): Node[] {
  const span = document.createElement("span");
  span.dataset.word = "";
  span.textContent = word;
  return i === 0 ? [span] : [document.createTextNode(" "), span];
}
