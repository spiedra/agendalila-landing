# Rebrand of the landing to the 2026 brand book

Date: 2026-11-30 · Branch: `feat/rebrand`

## Intent

AgendaLila has a new identity, designed by VickStudio (Victoria Acuña Castro) and
delivered as a brand book (`Libro de marca - Agenda Lila.pdf`) and a folder of logo
files. The landing still wears the old one: iCiel Cadena and Montserrat, a soft
lilac scale, no icon mark. This change rebuilds the landing's look and motion on
the new identity, so the site, the app icon, the social posts and the outdoor ads
read as one brand.

The brand book is the source of truth for identity (logo, colour, type, shapes).
For motion and layout, the reference sites are cargokite.com, daylightcomputer.com,
pizzatoits.it and intrepidautomation.com. The approved mockup is the combination of
both and is the visual target:
[`2026-11-30-rebrand-mockup.html`](2026-11-30-rebrand-mockup.html), opened in a
browser (it loads GSAP and Lenis from public CDNs).

## Goals

- Every section of the landing and the `/privacidad` page uses the brand book's
  palette, type and logo.
- The page has the reference sites' motion: smooth weighted scrolling, a logo intro,
  pinned sections driven by scroll, words that fill as they are read, and a giant
  wordmark at the close.
- The site's icons, social card and theme colour come from the new isotipo.
- The project's rules and design context describe the new identity, so later
  changes keep it.

## Non-goals

- **Copy.** What the site says stays as `src/data/` has it. No existing string is
  shortened or reworded, except where a rule already requires it. The new layout
  adds a few short labels as data (listed in § Sections).
- **Audience.** The brand book's target includes end clients. The landing stays
  addressed to business owners only (`CLAUDE.md`).
- **The lead form contract.** Fields, `functions/api/request-invite.js` and the
  `leads` table are untouched (`architecture.md` § Contracts). Only the form's look
  changes.
- **The secondary typefaces.** Coolvetica and the "Photoshoot" script appear in the
  brand book, but their web licences are unverified. The landing uses Outfit alone.
- **The admin app and the booking pages.** Different repositories.

## Anti-goals

It fails, even if every check passes, if:

- the motion hides content: anything is unreadable without JavaScript, with
  `prefers-reduced-motion`, or before an animation finishes;
- scrolling feels hijacked: pinned sections that trap the reader, or a smooth scroll
  that fights keyboard, anchor or screen-reader navigation;
- it stops working for a barbershop: the violet and lime must read as a brand, not
  as "feminine";
- it ships the generic AI look the rules ban, in the new colours (`frontend.md`
  § Brand, as amended below).

## Constraints

- **Static first** (`architecture.md`): prerendered HTML, no UI framework, no
  hydration. Motion is progressive enhancement over a complete page.
- **WCAG AA** (`frontend.md`). Measured contrast of the palette:

  | Pair                             | Ratio  | Use                               |
  | -------------------------------- | ------ | --------------------------------- |
  | violet `#7550F5` on white        | ~5.0:1 | interactive on light: allowed     |
  | white on violet `#7550F5`        | ~5.0:1 | text on violet buttons: allowed   |
  | lime `#D0F283` on navy `#2C2556` | ~11:1  | text and buttons on dark: allowed |
  | navy `#2C2556` on lime           | ~11:1  | text on lime: allowed             |
  | lilac `#AC97F7` on white         | ~2.5:1 | decoration only, never text       |
  | lime on white or mist            | ~1.2:1 | never text or a control           |

- **Reduced motion**: with `prefers-reduced-motion: reduce`, no intro, no smooth
  scroll, no pinning, no scrubbed animation. Every section renders in its final
  state.
- **Mobile first**, ~375px up, no horizontal scroll at any width.
- **Performance**: the motion scripts (GSAP core, ScrollTrigger, Lenis) are bundled
  and self-hosted by Astro from npm, not loaded from a CDN, and come to about 45 KB
  gzipped. The HTML and CSS paint without waiting for them; only the intro's cover
  (§ Motion) sits over the first visit's first seconds.

## Approaches

Three ways to build the motion were weighed; the user chose **B**.

- **A. Browser-native only.** CSS scroll-driven animations (`animation-timeline`)
  plus a little vanilla JavaScript. No dependency, light on phones. But Firefox
  ignores scroll-driven animations, pinning is fragile, and there is no smooth
  scroll, so the reference sites' feel is partly lost.
- **B. GSAP with ScrollTrigger, and Lenis.** The pair the reference sites use. Every
  effect, pinning included, works in every browser, Safari first (most owners open
  it on an iPhone). Costs ~45 KB gzipped and two dependencies, which
  `architecture.md` § Dependencies says need the user's approval. **Chosen; the
  user approved both dependencies on 2026-11-30.** GSAP is free for commercial use
  under its standard licence; Lenis is MIT.
- **C. Lenis with native CSS.** Smooth scroll from Lenis, effects in CSS. Half the
  weight of B, but inherits A's Firefox and pinning gaps.

## Identity

### Colour

The brand book's seven colours become the tokens; the old lilac scale and the
service-category accents built on it are removed.

| Token   | Hex       | Role                                                            |
| ------- | --------- | --------------------------------------------------------------- |
| navy    | `#2C2556` | dark ground (hero, founder), body text on light                 |
| violet  | `#7550F5` | interactive on light; the glow                                  |
| lilac   | `#AC97F7` | decoration: the logo's "lila", badges, chart bars, glow edges   |
| lime    | `#D0F283` | accent: the call to action on dark, highlights, badges, strip   |
| ink     | `#161616` | darkest ground (closing section)                                |
| mist    | `#F2F1F7` | light ground                                                    |
| grey    | `#D8D8D8` | hairlines and disabled states                                   |

The page alternates grounds: navy (hero), lime (strip), mist (problem, product,
FAQ), navy (founder), ink (closing). The violet glow is a large, blurred radial
gradient behind content on dark grounds only, never behind text on light ones, and
never on text itself.

### Type

Outfit (SIL Open Font License) for everything, at weights 300 to 700. Headlines 600
with tight tracking (about -0.035em) and line-height about 1; body 400 at 17px.
Self-hosted as woff2 in `public/fonts/`, replacing iCiel Cadena and the Google Fonts
request for Montserrat and Rounded Mplus 1c.

### Logo

The logo files, as delivered by VickStudio, are in
[`docs/brand/logos/`](../../brand/logos/) (`agenda-lila-22.svg` to `-31.svg`; the
numbers below refer to them). Copies replace `public/logos/`. Their fills
are rewritten as two CSS variables (main ink, "lila" accent), so one file serves
light and dark grounds:

| File         | Content                         | Used for                          |
| ------------ | ------------------------------- | --------------------------------- |
| 22           | wordmark, navy + lilac          | nav, footer, closing wordmark     |
| 24           | isotipo "al", navy + lilac      | the intro                         |
| 23, 25, 26   | isotipo on rounded tiles        | favicon, apple-touch, manifest    |
| 27–31        | wordmark and isotipo variants   | kept for reference; 28, 30, 31 also feed the legacy `public/logos/*.png` URLs, kept so outside links keep working |

The wordmark is the SVG, never re-typeset in a font. The isotipo appears in the
intro and the icons, nowhere else on the page.

### Shapes

From the brand book, used sparingly and never under text: the scalloped badge (a
circle with a wavy edge), the four-point sparkle, and a thick lime squiggle.

## Motion

One system for the whole page, in one module. Easing is expo-out
(`cubic-bezier(.19,1,.22,1)`), durations 0.6 to 1.4 s, nothing bounces.

| Moment              | Behaviour                                                                                            | Reference |
| ------------------- | ---------------------------------------------------------------------------------------------------- | --------- |
| Smooth scroll       | Lenis, lerp about 0.09; in-page anchors scroll through it                                             | all four  |
| Intro               | navy overlay: isotipo grows, wordmark unfolds left to right, five columns lift away in steps (~2.5 s) | Cargokite |
| Hero entry          | headline lines rise in turn, then lede, buttons and the phone mock                                   | Daylight  |
| Hero exit           | phone drifts up, glow swells, scrubbed to scroll                                                     | Daylight  |
| Rubros strip        | endless marquee whose speed follows scroll velocity                                                  | Cargokite |
| Filling headline    | words go from faint to full ink, scrubbed to scroll                                                  | Intrepid  |
| Pain cards          | section pins; cards slide up and stack, earlier ones shrink back                                     | Pizzato   |
| Product story       | section pins; scrolling steps through the five features, text and phone screen change together, snap per step, progress bar, tabs jump to a step | Cargokite, Pizzato |
| Founder photo       | slow parallax inside its frame                                                                       | Daylight  |
| Closing             | glow grows in; the giant wordmark rises out of it                                                    | Daylight  |
| Nav                 | the pill restyles to the ground beneath it (dark or light)                                           | Intrepid  |

The intro plays once per browser session, not on every load.

**Staging the intro** (my call). The bundled scripts load after first paint, so an
overlay they create would flash over an already painted hero. Instead, a tiny inline
script in `<head>` adds a class to `<html>` before paint, only when JavaScript runs,
reduced motion is off and the intro has not played this session. CSS turns that
class into a navy cover. The motion module plays the intro and removes the class; a
failsafe timeout of about 3 s removes it too, so a bundle that never arrives cannot
leave the page covered. No cover markup exists in the HTML.

**Fallbacks.** Without JavaScript, with reduced motion, or if the scripts fail to
load, the page is the static layout: no cover, headlines at full ink, the pain cards
and the five features laid out in sequence, unpinned.

## Sections

Order and data sources stay as `src/pages/index.astro` and `src/data/` have them.

| Section          | Ground          | Treatment                                                                                                                      |
| ---------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Nav              | follows section | wordmark left; links and a lime CTA in a pill; on phones the CTA reads "Solicitar" (new short label in `site.ts`)              |
| Hero             | navy + glow     | headline with the accent phrase in lime, phone mock of the day's agenda, a lime scalloped badge and squiggle                   |
| Rubros strip     | lime            | the hero's `rubros` as a marquee with sparkles                                                                                 |
| SocialProof      | mist            | the two stats as large Outfit figures beside the founder line; not in the mockup, so its layout is the builder's within this language |
| Problem          | mist            | filling headline, then the three pains as stacking cards in navy, violet and lime                                              |
| Features         | mist            | the product story, reusing the five `feature-mocks/` components restyled as phone screens. From about 600px up it pins, as in the mockup. On phones it does not pin (user's decision): the five features stack in order, each with its full description, every bullet and its own phone screen, which fades in as it enters |
| FounderStory     | navy + glow     | photo in a rounded frame with a lilac scalloped badge; the quote fills word by word                                            |
| FaqSection       | mist            | `<details>` list restyled; no scroll motion; not in the mockup                                                                 |
| FinalCta         | ink + glow      | headline with the accent word in lime, the existing form restyled on a solid tinted panel (no blur)                           |
| Footer           | ink             | giant wordmark, then links and contact from `site.ts`                                                                          |
| `/privacidad`    | mist            | tokens and type only                                                                                                           |

New strings, all added as data, none replacing existing copy:

- `site.ts`: a short CTA label, "Solicitar", for the nav on phones.
- `features.ts`: a one-word tab label per feature (Agenda, Clientes,
  Recordatorios, Reservas, Métricas), since the eyebrows are too long for tabs.
- `problems.ts`: a one-word label per pain card (WhatsApp, Cuaderno, Ausencias)
  (my call). The pain titles stay as the data has them; the mockup's rewording goes.

Content rules the mockup bent, which the build follows:

- Badge texts are data in `src/data/`, and each states something the copy already
  claims ("Sin doble reserva" comes from the Agenda feature). No invented badges
  (`content.md` § Truth).
- Mock data uses fictional names and services an aesthetics studio offers
  (`content.md` § Truth). The mockup's "Corte + barba" row goes.
- Features marked `soon` stay marked in the story (WhatsApp reminders).
- Two owner-facing strings use "clienta" outside mock UI, which `content.md`
  § Voice forbids, so they are the rewordings a rule requires:
  - the Recordatorios title in `features.ts`, "…recordarle a ninguna clienta.",
    becomes "Que no se te pase recordarle a nadie.";
  - the "Cuaderno + memoria" pain in `problems.ts`, "…entre tantas clientas, no te
    acordás de lo que prefiere cada una.", becomes "…entre tanta gente, no te
    acordás de lo que prefiere cada quien."

  The founder story's "cada clienta" stays: it is Estefanía describing her own
  studio, in her own words.
- The Métricas description's "sin que tengas que sumar nada vos misma" is gendered
  the same way and becomes "sin que tengas que sumar nada a mano" (found in the
  plan audit).
- The form's error state uses no colour outside the palette: it is told apart by
  shape and a mark, not by red (found in the plan audit).

## Rules and documents that change

The new identity contradicts the project's written design context, which is
updated in the same branch:

- **`.claude/rules/frontend.md` § Brand**: Outfit replaces iCiel Cadena and
  Montserrat; the isotipo is allowed in the intro and icons; violet is the
  interactive colour and lilac is decoration only; dark grounds and the violet glow
  are allowed on dark sections; the "purple gradients" ban becomes a ban on
  gradients on text, on light grounds and as purple-to-blue sweeps. The glass ban
  stays, with one exception (my call): the nav pill may use a backdrop blur, because
  it floats over every ground and must stay legible on all of them. Nothing else
  blurs what is behind it.
- **`.claude/rules/frontend.md` § Styling**: motion may also animate `clip-path` for
  the intro's wordmark reveal; everything else stays transform and opacity.
- **`.claude/rules/architecture.md`**: GSAP, ScrollTrigger and Lenis are approved
  dependencies; the page-wide motion module gets a row in § Layers; "interactivity
  is a small script inside the component that needs it" stays true for everything
  except that module.
- **`.impeccable.md`**: rewritten for the new identity (palette, type, logo,
  shapes, motion, the reference sites).
- **`docs/adr/`**: one record for the rebrand and the motion dependencies: why GSAP
  and Lenis over native CSS, and what the fallback guarantees.
- **`README.md`**: only if a command or the fonts' source changes.

## Assets

- Favicon, apple-touch icon and manifest icons from the isotipo tile; theme colour
  navy.
- A new Open Graph image (1200×630) in the new identity.
- The founder photo stays. No new photography is needed for this change.

## Left to the builder

- How the motion module is split into files, and how sections declare what they
  animate (data attributes or one setup per section).
- SocialProof's and the FAQ's exact layouts, within the language above.
- The Open Graph image's composition.
- How the phone screens are adapted from the existing `feature-mocks/` components.
- Whether the intro's once-per-session flag uses `sessionStorage` or a cookie.
- Exact sizes, spacing and breakpoints, matching the mockup.
