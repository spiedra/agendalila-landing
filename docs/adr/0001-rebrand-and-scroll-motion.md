# 0001. Rebrand to the 2026 brand book, with GSAP and Lenis for scroll motion

Date: 2026-11-30 · Status: accepted

## Context

AgendaLila has a new identity, designed by VickStudio and delivered as a brand book
and a folder of logo files. It replaces the old fonts, the lilac scale and the
typographic wordmark with Outfit, a seven-colour palette, an SVG logo and an
isotipo. The landing is rebuilt on it so the site, the app icon and the social
posts read as one brand.

The motion targets four reference sites: cargokite.com, daylightcomputer.com,
pizzatoits.it and intrepidautomation.com. They share smooth weighted scrolling,
pinned sections driven by scroll, words that fill as they are read, and a logo
intro. `architecture.md` requires the user's approval for any npm dependency.

## Decision

Build the motion with GSAP and its ScrollTrigger plugin, and Lenis for smooth
scroll, bundled from npm and self-hosted by Astro, never loaded from a CDN. The user
approved both dependencies on 2026-11-30. GSAP is free for commercial use under its
standard licence; Lenis is MIT. The motion lives in one module,
`src/scripts/motion/`, and enhances a page that is complete without it.

## Alternatives

- **Browser-native CSS** (scroll-driven animations plus a little vanilla script). No
  dependency and light on phones, but Firefox ignores scroll-driven animations,
  pinning is fragile, and there is no smooth scroll, so the reference sites' feel is
  partly lost. Lost on browser coverage and feel.
- **Lenis with native CSS.** Half the weight, with smooth scroll from Lenis and the
  effects in CSS, but it inherits the first option's Firefox and pinning gaps. Lost
  on the same gaps.

## Consequences

- About 45 KB gzipped of script and two new dependencies to keep up to date.
- Every effect, pinning included, works in every browser, Safari first, where most
  owners open the site on an iPhone.
- The static fallback is a guarantee, not a nicety: without JavaScript, with
  `prefers-reduced-motion: reduce`, or if the bundle fails to load, every section
  renders in its final, readable state, unpinned and with no intro cover. A failsafe
  timeout removes the cover if the bundle never arrives.
- The rules change with it: `frontend.md` allows `clip-path` for the intro and the
  nav pill's backdrop blur, and `architecture.md` names the dependencies and the
  motion module's place.
