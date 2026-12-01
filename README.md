# agendalila-landing

Marketing/sales landing for **AgendaLila** — the booking + CRM SaaS for salons, barbershops, nail bars, spas & aesthetics businesses. Lives at **agendalila.com**.

Invitation-only product → the landing's job is to tell the story and capture access requests. It does **not** sell self-serve or show pricing.

## Stack

- **[Astro](https://astro.build/)** — static site generator
- **[Tailwind CSS](https://tailwindcss.com/)** — via `@tailwindcss/vite`
- **[@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/)**
- **[Cloudflare Pages](https://pages.cloudflare.com/)** — hosting, previews and the request form's function
- **[GSAP](https://gsap.com/)** — with ScrollTrigger, scroll-driven motion ([ADR 0001](docs/adr/0001-rebrand-and-scroll-motion.md))
- **[Lenis](https://lenis.darkroom.engineering/)** — smooth scrolling ([ADR 0001](docs/adr/0001-rebrand-and-scroll-motion.md))
- **TypeScript** — strict

Versions: `package.json`.

## Development

```bash
npm install
npm run dev      # dev server
npm run build    # static output → dist/
npm run preview
```

## Deployment

Cloudflare Pages, Git-integrated: build `npm run build`, output `dist/`. Every pushed branch gets a preview URL. **`master` is production** (`agendalila.com`) and changes only through a merged pull request. Branches, commits, pull requests and merging: `.claude/rules/git.md`.

## Operations

### Request form

The form posts to `functions/api/request-invite.js`, which saves a lead to D1 and sends a notification email through Resend. Cloudflare Email Routing forwards `info@agendalila.com` to the owner's inbox; it only receives, and Resend does all sending.

| Binding or variable | Kind                                     | Purpose                                                                                                                                            |
| ------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DB`                | D1 binding (database `agendalila-leads`) | Lead storage. Schema: `schema.sql`.                                                                                                                |
| `RESEND_API_KEY`    | Secret                                   | Notification email.                                                                                                                                |
| `LEAD_NOTIFY_TO`    | Optional variable                        | Notification recipient; the default is in the function.                                                                                            |
| `LEAD_NOTIFY_FROM`  | Optional variable                        | Notification sender; the default is in the function. Must be on a Resend-verified domain: the apex `agendalila.com` is not, and Resend rejects it. |

Bindings are set per environment (Production, Preview) in the Pages project's settings. The form works on a preview deployment only when Preview has them too.

Wrangler needs a login first: `npx wrangler login`. Then:

```bash
# Apply the schema
npx wrangler d1 execute agendalila-leads --remote --file=./schema.sql
# Read the leads
npx wrangler d1 execute agendalila-leads --remote --command "SELECT * FROM leads ORDER BY created_at DESC"
# Stream the function's logs (add --environment preview for previews)
npx wrangler pages deployment tail --project-name agendalila-landing
```

### Troubleshooting

- **Pushes stop deploying.** The Pages project can lose its GitHub connection ("disconnected from your Git account" in the dashboard). Reconnect Git in the project's settings.
- **A deploy isn't visible on agendalila.com.** The apex caches HTML at the edge. Check the deployment's `*.pages.dev` URL, or add a `?cb=<anything>` query.
- **A lead is saved but no email arrives.** The notification is best-effort, so a rejected send never fails the request. The usual cause is a sender outside a Resend-verified domain.

### Social image and icons

The icons and logos come from the brand's SVGs in `docs/brand/logos/`. `public/favicon.svg` is the isotipo tile (`agenda-lila-23.svg`) with its fills written inline. The raster files are browser screenshots, since the project has no image dependency:

| File                                                        | Size      | Source                                                       |
| ----------------------------------------------------------- | --------- | ------------------------------------------------------------ |
| `public/favicon.png`, `icon-192.png`, `icon-512.png`        | square    | `favicon.svg`, on a transparent ground                       |
| `public/apple-touch-icon.png`                               | 180×180   | the tile's "al" on a full-bleed lilac square (iOS rounds it) |
| `public/logos/logo-wordmark-{dark,white,lilac}.png`         | 800×406   | `agenda-lila-22`, `-28`, `-30`                               |
| `public/logos/logo-icon-{lilac,white}.png`                  | 192×155   | `agenda-lila-24`, `-31`                                      |
| `public/og-image.jpg`                                       | 1200×630  | navy, the violet glow, the white wordmark and the hero's `h1` |

The `logos/*.png` files are kept only so links from other sites keep working; the page inlines the SVGs (`src/components/Logo.astro`). To redo one: load an HTML page holding the SVG (or the card's markup, with Outfit embedded) in a headless browser at the target viewport, and screenshot it with a transparent background (JPEG for the card) straight into `public/`.

## Conventions

- What every change must satisfy (git, methodology, architecture, code, documentation, observability, frontend, content): `.claude/rules/`. `CLAUDE.md` is Claude Code's entry point.
- Visual design context: `.impeccable.md`. The review of the Claude Design handoff the site was built from: `docs/2026-05-26-marketing-saas-design-audit.md`.
- The architecture mirrors the sibling `amorelila-landing` repo.
