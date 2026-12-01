---
paths:
  - "src/**"
  - "functions/**"
  - "public/**"
  - "astro.config.mjs"
  - "package.json"
  - "schema.sql"
  - "wrangler.jsonc"
  - "scripts/**"
---

# Architecture

Where each kind of code lives, and what may depend on what. Siblings own their
topics: naming → `clean-code.md`, styling → `frontend.md`, errors and logs →
`observability.md`.

## Static first

Every page is prerendered HTML. No server rendering, no UI framework, no `client:*`
hydration. Interactivity is a small vanilla `<script>` inside the component that
needs it, and the content works without it. The one exception is the page-wide
motion module, which only enhances a page that is already complete.

## Layers

| Path                           | Owns                                                                                                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/data/`                    | Every visitor-facing string, typed, one module per section.                                                                                                                         |
| `src/components/`              | One component per page section, and the shared primitives repeated patterns are built from. `feature-mocks/` holds the product illustrations, the only components with copy inline. |
| `src/layouts/BaseLayout.astro` | The document shell: `<head>`, meta, Open Graph, JSON-LD.                                                                                                                            |
| `src/pages/`                   | Routes, composing sections. No logic.                                                                                                                                               |
| `src/scripts/motion/`          | Page-wide scroll motion: smooth scroll, the intro, pinning, scrubbed reveals. Enhancement only; the page is complete without it.                                                    |
| `src/assets/logos/`            | Logo SVGs the components inline.                                                                                                                                                    |
| `src/styles/global.css`        | Design tokens and base styles.                                                                                                                                                      |
| `functions/`                   | The only server code, routed by file path and compiled into the Worker's script by `npm run build:worker`. Plain JS without npm dependencies; `astro dev` does not run it.          |
| `public/`                      | Static assets, served as-is.                                                                                                                                                        |
| `wrangler.jsonc`               | Both Workers' configuration (prod at the top level, dev under `env.dev`): account, static assets, bindings, compatibility date. No secrets.                                         |
| `scripts/`                     | The deploy scripts the workflows call, with their bash tests under `scripts/tests/`.                                                                                                |

- A section component imports its own data module. Data modules import no
  components.
- Secrets live in Worker secrets and GitHub Environments; service configuration in
  `wrangler.jsonc` bindings. Never in code. `README.md` § Operations lists them.

## Contracts

**The lead form** is shared by the form in `FinalCta.astro`, `FIELDS` in
`functions/api/request-invite.js`, and the `leads` table in `schema.sql`. Change all
three together, with a D1 migration, and mark the commit `BREAKING CHANGE`
(`git.md`).

## Dependencies

No npm dependency or third-party script is added without the user's approval. The
platform and the existing stack come first.

Approved: `gsap` (with ScrollTrigger) and `lenis`, for the scroll motion, bundled from
npm and never loaded from a CDN. The reasoning is in
[ADR 0002](../../docs/adr/0002-rebrand-and-scroll-motion.md).
