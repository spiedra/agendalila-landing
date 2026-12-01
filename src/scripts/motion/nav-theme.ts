/**
 * Keeps the fixed nav legible over every section: the nav takes the ground
 * (`data-ground="dark" | "light"`) of the section passing beneath it, read from
 * that section's `data-nav`. The nav's CSS restyles its pills from that
 * attribute; this module only decides which ground it is on.
 */
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Ground = "dark" | "light";

/**
 * Follow the ground beneath the nav as the page scrolls.
 *
 * @param nav - the fixed nav, carrying `data-ground`
 */
export function navTheme(nav: HTMLElement): void {
  const probe = () => nav.getBoundingClientRect().top + nav.offsetHeight / 2;
  const sections = document.querySelectorAll<HTMLElement>("[data-nav]");

  for (const section of sections) {
    ScrollTrigger.create({
      trigger: section,
      start: () => `top ${probe()}px`,
      end: () => `bottom ${probe()}px`,
      onToggle: (self) => {
        if (self.isActive) setGround(nav, groundOf(section));
      },
    });
  }

  const current = [...sections].find((section) => {
    const box = section.getBoundingClientRect();
    return box.top <= probe() && box.bottom > probe();
  });
  if (current) setGround(nav, groundOf(current));
}

function groundOf(section: HTMLElement): Ground {
  return section.dataset.nav === "light" ? "light" : "dark";
}

function setGround(nav: HTMLElement, ground: Ground): void {
  nav.dataset.ground = ground;
}
