/**
 * The product story's motion. On a screen with room for it (`PIN_ROOM`), the
 * story's block pins to the screen and scrolling steps through the features
 * one at a time: the text and the phone screen change together, each step
 * snaps into place, a bar along the bottom shows how far the story has gone,
 * and the tabs jump to a step. On any other screen nothing pins: each
 * feature's phone fades and rises in as it scrolls into view.
 *
 * Without this module the story is its stacked layout (`Features.astro`), every
 * feature in sequence. This module alone switches the block to its pinned
 * layout, by adding `story--pinned`, and only while the screen has room. On a
 * smaller screen (a phone, upright or on its side, or a short window) the
 * pinned frame would be shorter than the tabs and a feature's text, and would
 * clip them; the stacked layout shows every word.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

/** The class that lays the story out as one pinned frame (`Features.astro`). */
const PINNED_CLASS = "story--pinned";
/**
 * The screens the pinned frame fits, in CSS px: from each width up, the
 * smallest viewport height that holds the nav's 72px, the tab row, the tallest
 * feature's text and 24px below it. The narrower the column, the taller the
 * text wraps, so the height steps down as the width grows. Measured against
 * the copy in `src/data/features.ts`, with about 30px to spare at each step:
 * longer copy needs these raised. To measure again, pin the story at a width,
 * scroll to each step, and compare the bottom of that step's text block with
 * the bottom of the frame.
 */
const PIN_ROOM = [
  { minWidth: 600, minHeight: 700 },
  { minWidth: 768, minHeight: 620 },
  { minWidth: 1000, minHeight: 580 },
];
const PINNED_QUERY = PIN_ROOM.map(
  ({ minWidth, minHeight }) =>
    `(min-width: ${minWidth}px) and (min-height: ${minHeight}px)`,
).join(", ");
/**
 * Scroll from one feature's step to the next while pinned, in % of the
 * viewport's height.
 */
const STEP_LENGTH_PERCENT = 90;
/** Seconds the snap to the nearest step takes, once scrolling stops. */
const SNAP_DURATION = 0.6;
/** Seconds a tab's scroll to its step takes. */
const TAB_SCROLL_DURATION = 1.2;
/** Seconds the outgoing feature takes to leave, and the incoming to arrive. */
const LEAVE_DURATION = 0.6;
const ENTER_DURATION = 0.8;
/** How far the text moves as it leaves and arrives, in px, by direction. */
const TEXT_LEAVE_Y = 30;
const TEXT_ENTER_Y = 40;
/** How far the screen moves as it leaves and arrives, in % of its height. */
const SCREEN_LEAVE_Y_PERCENT = 8;
const SCREEN_ENTER_Y_PERCENT = 12;
/** How far a stacked phone rises as it enters, in px, and in how long. */
const PHONE_RISE_Y = 40;
const PHONE_RISE_DURATION = 1;

/** The parts of the story the motion moves, in feature order. */
interface StoryParts {
  texts: HTMLElement[];
  phones: HTMLElement[];
  tabs: HTMLButtonElement[];
  progress: HTMLElement | null;
}

/**
 * Pin the story and step it through its features on a screen with room for
 * it (`PIN_ROOM`); otherwise let each phone rise in as it enters. A resize
 * across that line either way switches between the two: `gsap.matchMedia`
 * reverts the GSAP side, and the pinned branch's cleanup removes what GSAP did
 * not make, the class and the tab listeners.
 *
 * @param stage - the element marked `data-motion="story"`, holding the tabs,
 *   one `[data-story-text]` and one `[data-story-phone]` per feature, and the
 *   progress bar
 * @param lenis - the page's smooth scroll, which carries a tab's jump
 */
export function productStory(stage: HTMLElement, lenis: Lenis): void {
  const parts: StoryParts = {
    texts: gsap.utils.toArray<HTMLElement>("[data-story-text]", stage),
    phones: gsap.utils.toArray<HTMLElement>("[data-story-phone]", stage),
    tabs: gsap.utils.toArray<HTMLButtonElement>("[data-story-tab]", stage),
    progress: stage.querySelector<HTMLElement>("[data-story-progress]"),
  };
  if (parts.texts.length < 2) return;

  // One entry with an always-true condition runs on every screen, and is
  // reverted and run again whenever `pinned` flips: the stacked branch is the
  // exact complement of the pinned one, which a second media query written
  // out by hand could drift from.
  gsap
    .matchMedia()
    .add({ pinned: PINNED_QUERY, always: "all" }, (context) =>
      context.conditions?.pinned
        ? pinStory(stage, parts, lenis)
        : riseInPhones(parts.phones),
    );
}

/**
 * Lay the story out as one frame, pin it for one step of scroll per feature
 * and show the feature the scroll is on.
 *
 * @returns the cleanup that undoes what `gsap.matchMedia` does not revert
 */
function pinStory(
  stage: HTMLElement,
  { texts, phones, tabs, progress }: StoryParts,
  lenis: Lenis,
): () => void {
  const count = texts.length;
  const lastStep = count - 1;
  stage.classList.add(PINNED_CLASS);

  gsap.set([...texts.slice(1), ...phones.slice(1)], { autoAlpha: 0 });
  let current = 0;
  markCurrentTab(tabs, current);

  const everyPart = [...texts, ...phones];
  const show = (next: number): void => {
    if (next === current) return;
    const direction = next > current ? 1 : -1;
    const outgoing = [texts[current], phones[current]];
    gsap.killTweensOf(everyPart);
    gsap.set(
      everyPart.filter((part) => !outgoing.includes(part)),
      { autoAlpha: 0 },
    );
    gsap.to(texts[current], {
      autoAlpha: 0,
      y: -TEXT_LEAVE_Y * direction,
      duration: LEAVE_DURATION,
      ease: "expo.out",
    });
    gsap.fromTo(
      texts[next],
      { autoAlpha: 0, y: TEXT_ENTER_Y * direction },
      { autoAlpha: 1, y: 0, duration: ENTER_DURATION, ease: "expo.out" },
    );
    gsap.to(phones[current], {
      autoAlpha: 0,
      yPercent: -SCREEN_LEAVE_Y_PERCENT * direction,
      duration: LEAVE_DURATION,
      ease: "expo.out",
    });
    gsap.fromTo(
      phones[next],
      { autoAlpha: 0, yPercent: SCREEN_ENTER_Y_PERCENT * direction },
      { autoAlpha: 1, yPercent: 0, duration: ENTER_DURATION, ease: "expo.out" },
    );
    markCurrentTab(tabs, next);
    current = next;
  };

  const pin = ScrollTrigger.create({
    trigger: stage,
    start: "top top",
    end: `+=${lastStep * STEP_LENGTH_PERCENT}%`,
    pin: true,
    // Snap to the nearest step, whichever way the scroll was last moving and
    // however fast: under Lenis the sampled direction and velocity come from
    // its easing tail, and trusting them can send a gesture that stops almost
    // on the next step back to the one it left.
    snap: {
      snapTo: 1 / lastStep,
      directional: false,
      inertia: false,
      duration: SNAP_DURATION,
      ease: "expo.out",
    },
    onUpdate: (self) => {
      if (progress) gsap.set(progress, { scaleX: self.progress });
      show(Math.min(lastStep, Math.round(self.progress * lastStep)));
    },
  });

  // ScrollTrigger measures its triggers in the order they were made. After a
  // resize re-runs this branch, the pin is the newest, and the triggers below
  // it (the founder's, the closing's) would be measured before its spacer
  // exists; put them back in page order.
  ScrollTrigger.sort();

  const jumpTo = (step: number): void => {
    const distance = pin.end - pin.start;
    lenis.scrollTo(pin.start + (distance * step) / lastStep, {
      duration: TAB_SCROLL_DURATION,
    });
  };
  const listeners = tabs.map((tab, step) => {
    const onClick = (): void => jumpTo(step);
    tab.addEventListener("click", onClick);
    return onClick;
  });

  // `gsap.matchMedia` reverts what this function made as it ran; the tweens
  // `show` starts later on scroll are not among them, so they go here.
  return () => {
    gsap.killTweensOf(everyPart);
    gsap.set(everyPart, { clearProps: "opacity,visibility,transform" });
    if (progress) gsap.set(progress, { clearProps: "transform" });
    stage.classList.remove(PINNED_CLASS);
    tabs.forEach((tab, step) => {
      tab.removeEventListener("click", listeners[step]);
      tab.removeAttribute("aria-current");
    });
  };
}

/** Mark the tab of the feature on screen as the current step, and no other. */
function markCurrentTab(tabs: HTMLButtonElement[], current: number): void {
  tabs.forEach((tab, step) => {
    if (step === current) tab.setAttribute("aria-current", "step");
    else tab.removeAttribute("aria-current");
  });
}

/** Fade and raise each stacked phone in as it scrolls into view. */
function riseInPhones(phones: HTMLElement[]): void {
  for (const phone of phones) {
    gsap.from(phone, {
      autoAlpha: 0,
      y: PHONE_RISE_Y,
      duration: PHONE_RISE_DURATION,
      ease: "expo.out",
      scrollTrigger: { trigger: phone, start: "top 85%" },
    });
  }
}
