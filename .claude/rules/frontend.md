---
paths:
  - "src/**/*.{astro,css}"
---

# Frontend and styling

How the site looks, and how it stays accessible. Siblings own their topics:
structure → `architecture.md`, copy → `content.md`. The full design context (users,
personality, principles) is `.impeccable.md`.

## Styling

- Tailwind utilities in markup. A scoped `<style>` only for what utilities can't
  express, such as pseudo-elements and `[open]` states. No `@apply`, and no global
  CSS outside `src/styles/global.css`.
- Colors, fonts, radii, shadows, easing and durations come from the tokens in
  `src/styles/global.css`. A value that isn't there becomes a token first: no raw hex
  or `rgba()` in components.
- The Tailwind scale first. An arbitrary value (`text-[17px]`) only to match a
  specific design value.
- Mobile first: base styles for a ~375px screen, enhanced with `md:` and `lg:`. No
  horizontal scroll at any width.
- Motion, anything that moves, animates `transform` and `opacity` only, eases out,
  never bounces, and never bypasses the global `prefers-reduced-motion` reset. The
  one exception is `clip-path`, for the intro's wordmark reveal.
- A colour _state_ change (a hover, the nav restyling to its ground, the current
  story tab) may use a short CSS colour transition. It moves nothing, so it is not
  motion.

## Accessibility (WCAG AA)

- Interactive elements are violet (`--color-violet`) on a light ground and lime on a
  dark one. Lilac is decoration only: never text, a link or a button. Lime is never
  text or a control on a light ground, where it fails contrast.
- One `h1` per page, headings in order, each section with an `id`.
- Everything interactive is reachable by keyboard and shows the focus ring; never
  remove the outline. Touch targets are at least 44px.
- Decorative SVGs and images are `aria-hidden="true"`; content images have a
  meaningful `alt`; every form field has a label.

## Brand

- Typography: Outfit for everything, headings with `clamp()` sizes. Never Inter,
  Roboto, Open Sans or a system font for display.
- The logotype is the SVG (`Logo.astro`), never re-typeset in a font. The isotipo
  appears only in the intro and the icons.
- Dark grounds (navy, ink) and the violet glow are allowed on dark sections. The
  glow is a blurred radial gradient behind content, never behind text on a light
  ground and never on text itself.
- The site reads as well for a barbershop as for a salon: violet and lime are a
  brand, not a gender.
- No Liquid Glass (the admin app's look) and no butterfly motif (the salon brand's).
  The nav pill's backdrop blur is the one glass allowed, because it floats over
  every ground. Nothing else blurs what is behind it.
- Layouts are asymmetric and text is left-aligned, with spacing that scales through
  `clamp()`.
- Photos are real and span the businesses the site speaks to (barbershop, nails,
  spa, aesthetics). Never stock imagery.
- Error states use no colour outside the palette: shape and a mark tell them apart.
- Never the generic AI look: gradient text, gradients on a light ground,
  purple-to-blue sweeps, decorative glassmorphism, nested cards, grids of identical
  icon cards, everything centered, a pure black ground (white only as text or a mock
  screen).
