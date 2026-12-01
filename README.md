# agendalila-landing

Marketing/sales landing for **AgendaLila** — the booking + CRM SaaS for salons, barbershops, nail bars, spas & aesthetics businesses. Lives at **agendalila.com**.

Invitation-only product → the landing's job is to tell the story and capture access requests. It does **not** sell self-serve or show pricing.

## Stack

- **[Astro](https://astro.build/)** — static site generator
- **[Tailwind CSS](https://tailwindcss.com/)** — via `@tailwindcss/vite`
- **[@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/)**
- **[Cloudflare Workers](https://developers.cloudflare.com/workers/)** — two Workers (dev, prod) serve the build as static assets and run the request form's function; leads go to [D1](https://developers.cloudflare.com/d1/). Configuration: `wrangler.jsonc`.
- **[GSAP](https://gsap.com/)** — with ScrollTrigger, scroll-driven motion ([ADR 0002](docs/adr/0002-rebrand-and-scroll-motion.md))
- **[Lenis](https://lenis.darkroom.engineering/)** — smooth scrolling ([ADR 0002](docs/adr/0002-rebrand-and-scroll-motion.md))
- **TypeScript** — strict

Versions: `package.json`; Node: `.node-version`.

## Development

```bash
npm install
npm run dev        # Astro dev server, http://127.0.0.1:4321 — the site without the form
npm run dev:full   # the site and the form in Cloudflare's runtime, http://127.0.0.1:8798
npm run build      # static output → dist/
npm run preview
```

`npm run dev` does not run `functions/`, so the request form fails there. `npm run dev:full` builds the Worker (`npm run build:worker`), applies `schema.sql` to a **local** D1 database (state under `.wrangler/`, never the remote databases) and serves the dev Worker's configuration locally. Before the first run, copy `.dev.vars.example` to `.dev.vars.dev` (git-ignored) and leave `RESEND_API_KEY` empty: the function then saves the lead and skips the email, while a real key sends real email.

## Deployment

GitHub flow on `master`: local → pull request → `master` deploys **dev** → a manual Action promotes the same commit to **prod**. Nothing reaches agendalila.com without running on dev first. Why it is shaped this way: [`docs/adr/0001-workers-and-the-dev-prod-flow.md`](docs/adr/0001-workers-and-the-dev-prod-flow.md). Branches, commits, pull requests and merging: [`.claude/rules/git.md`](.claude/rules/git.md).

| Environment | Cloudflare Worker         | URL                                                                   | D1 database               | How code gets there                                                |
| ----------- | ------------------------- | --------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------ |
| Local       | none                      | `http://127.0.0.1:4321` (`dev`), `http://127.0.0.1:8798` (`dev:full`) | local, under `.wrangler/` | `npm run dev`, `npm run dev:full`                                  |
| Dev         | `agendalila-landing-dev`  | its `workers.dev` URL, behind Cloudflare Access                       | `agendalila-leads-dev`    | Every merge to `master` (`.github/workflows/deploy-dev.yml`)       |
| Prod        | `agendalila-landing-prod` | https://agendalila.com (Custom Domain)                                | `agendalila-leads`        | **Deploy prod**, run by hand (`.github/workflows/deploy-prod.yml`) |

Both Workers live in the one Cloudflare account pinned as `account_id` in `wrangler.jsonc`. A Wrangler login can see more than one account, so every command below that acts on Cloudflare runs after `npx wrangler login` and with `CLOUDFLARE_ACCOUNT_ID` set to that id, as the first line of the command block in § Request form does. Dev is open only to the people its Cloudflare Access policy allows; the policy and the Custom Domain are dashboard settings, never set by a deploy.

### The flow

1. **Branch** from `master`.
2. **Work locally.** Before opening the pull request, run the checks of [`.claude/rules/methodology.md`](.claude/rules/methodology.md) step 6; a change under `functions/` runs in `npm run dev:full`.
3. **Open a pull request to `master`.** CI (`.github/workflows/ci.yml`) runs the job `ci`: type check, format check, the Worker build, a dry-run deploy of both Workers, and the deploy scripts' shellcheck and tests. It reads no secret.
4. **Merge** once `ci` is green.
5. **Dev deploys by itself**, as a Worker version tagged with the commit SHA. Check the change on dev.
6. **Promote to prod:** Actions → **Deploy prod** → _Run workflow_ on `master`. It:
   - reads the commit dev serves, and refuses unless one SHA-tagged version serves 100% of dev;
   - refuses if that commit is not on `master`, or is not `landing-prod`'s commit or a descendant of it: a promotion only moves prod forward;
   - rebuilds that commit and deploys it to `agendalila-landing-prod`;
   - moves the Git tag `landing-prod` to it.

## Operations

### Common operations

- **What does prod run?** `git log -1 landing-prod`, after `git fetch origin --force --tags` (Deploy prod moves the tag, and Git does not update a moved tag without `--force`).
- **What would the next promotion ship?** `git log landing-prod..master`.
- **Deploy prod refuses with "carries no commit SHA tag".** Dev serves a version that did not come from Deploy dev, as a secret change, a dashboard rollback or a deploy by hand leaves, and Deploy prod promotes only a tagged one. Re-run **Deploy dev** on `master`, then promote.
- **Roll prod back.** Revert the bad commit on `master` through a pull request. Dev deploys the revert; check it there, then run **Deploy prod**. A promotion only moves forward: re-running an older Deploy dev does put dev back on that older commit, but Deploy prod then refuses to promote anything behind `landing-prod`, so prod never rolls back that way. A dashboard rollback is for an emergency only: the next promotion overrides it.
- **Deploy prod deployed but the tag job failed.** Prod serves the commit and `landing-prod` still names the previous one. Open that run and choose **Re-run failed jobs**: the tag job moves the tag to the commit the run promoted.
- **Never deploy by hand.** No `wrangler deploy` or `wrangler versions deploy` against either Worker: it skips review and dev, and leaves the Worker serving an untagged version.

### Secrets and keys

| Where                                | Name                   | What                                                                                                                                       |
| ------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| GitHub Environments `dev` and `prod` | `CLOUDFLARE_API_TOKEN` | Cloudflare user token `github-agendalila-landing-deploy`, scoped to the one account: _Workers Scripts: Edit_ and _Account Settings: Read_. |
| Worker `agendalila-landing-dev`      | `RESEND_API_KEY`       | Resend key for dev's notification email.                                                                                                   |
| Worker `agendalila-landing-prod`     | `RESEND_API_KEY`       | Resend key for prod's notification email, separate from dev's.                                                                             |

- Both Environments release their token only to workflows running on `master` (deployment branches: `master`; administrator bypass off). That lock, not the workflows' own ref check, is what stops a branch from deploying, even a branch that edits a workflow. There are no repository-level secrets, and `ci.yml` reads none.
- **Change a Worker secret:** `npx wrangler secret put RESEND_API_KEY --env dev` (dev) or `npx wrangler secret put RESEND_API_KEY` (prod), with the account set. Deploys keep secrets. A secret change leaves the Worker serving an untagged version: on dev, re-run **Deploy dev** afterwards (§ Common operations); on prod, the next **Deploy prod** tags it again.
- **Rotate the Cloudflare token:** roll it in Cloudflare (My Profile → API Tokens), then update `CLOUDFLARE_API_TOKEN` in **both** GitHub Environments (Settings → Environments). A bad or expired token fails a deploy at its first Wrangler call with `Authentication error [code: 10000]`.

### Request form

The form posts to `functions/api/request-invite.js`, which runs inside each Worker, saves a lead to D1 and sends a notification email through Resend. Notifications go to `info@agendalila.com`, which Cloudflare Email Routing forwards to the owner's inbox; Email Routing only receives, and Resend does all sending. Dev's test leads notify the same inbox.

| Binding or variable | Kind                                                     | Purpose                                                                                                                                            |
| ------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DB`                | D1 binding, per Worker in `wrangler.jsonc` (table above) | Lead storage. Schema: `schema.sql`.                                                                                                                |
| `RESEND_API_KEY`    | Worker secret (§ Secrets and keys)                       | Notification email. Without it, the lead is saved and no email is sent.                                                                            |
| `LEAD_NOTIFY_TO`    | Optional variable, unset on both Workers                 | Notification recipient; the default is in the function.                                                                                            |
| `LEAD_NOTIFY_FROM`  | Optional variable, unset on both Workers                 | Notification sender; the default is in the function. Must be on a Resend-verified domain: the apex `agendalila.com` is not, and Resend rejects it. |

With the account set (§ Deployment):

```bash
export CLOUDFLARE_ACCOUNT_ID=3e7335746b2004d01df40c57db7916c2
# Read the leads (prod, then dev)
npx wrangler d1 execute agendalila-leads --remote --command "SELECT * FROM leads ORDER BY created_at DESC"
npx wrangler d1 execute agendalila-leads-dev --remote --env dev --command "SELECT * FROM leads ORDER BY created_at DESC"
# Apply the schema to a remote database
npx wrangler d1 execute agendalila-leads --remote --file=./schema.sql
# Stream a Worker's logs (prod; add --env dev for dev)
npx wrangler tail
```

Logs are also kept in the Cloudflare dashboard, on each Worker's Observability tab (Workers Observability, enabled in `wrangler.jsonc`).

### Troubleshooting

- **A lead is saved but no email arrives.** The notification is best-effort, so a rejected send never fails the request. The usual cause is a sender outside a Resend-verified domain.
- **A deploy created a Worker nobody expected.** Wrangler answers `[code: 10007]` both for a Worker that does not exist yet and for a wrong account or Worker name, and `scripts/deploy-version.sh` creates the Worker on that code. The `account_id` pinned in `wrangler.jsonc` guards against a wrong account; check it and the Worker names there, then delete the stray Worker in the dashboard.

### Social image and icons

The icons and logos come from the brand's SVGs in `docs/brand/logos/`. `public/favicon.svg` is the navy isotipo tile (`agenda-lila-26.svg`) with its fills written inline. The raster files are browser screenshots, since the project has no image dependency:

| File                                                 | Size                      | Source                                                        |
| ---------------------------------------------------- | ------------------------- | ------------------------------------------------------------- |
| `public/favicon.png`, `icon-192.png`, `icon-512.png` | 180×180, 192×192, 512×512 | `favicon.svg`, on a transparent ground                        |
| `public/apple-touch-icon.png`                        | 180×180                   | the tile's "al" on a full-bleed navy square (iOS rounds it)   |
| `public/logos/logo-wordmark-{dark,white,lilac}.png`  | 800×406                   | `agenda-lila-22`, `-28`, `-30`                                |
| `public/logos/logo-icon-{lilac,white}.png`           | 192×155                   | `agenda-lila-24`, `-31`                                       |
| `public/og-image.jpg`                                | 1200×630                  | navy, the violet glow, the white wordmark and the hero's `h1` |

The `logos/*.png` files are kept only so links from other sites keep working; the page inlines the SVGs (`src/components/Logo.astro`). To redo one: load an HTML page holding the SVG (or the card's markup, with Outfit embedded) in a headless browser at the target viewport, and screenshot it with a transparent background (JPEG for the card) straight into `public/`.

## Conventions

- What every change must satisfy (git, methodology, architecture, code, documentation, observability, frontend, content): `.claude/rules/`. `CLAUDE.md` is Claude Code's entry point.
- Why it is shaped this way: `docs/adr/`.
- Visual design context: `.impeccable.md`. The review of the Claude Design handoff the site was built from: `docs/2026-05-26-marketing-saas-design-audit.md`.
- The architecture mirrors the sibling `amorelila-landing` repo.
