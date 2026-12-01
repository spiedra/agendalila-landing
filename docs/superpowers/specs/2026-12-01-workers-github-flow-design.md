# Landing: GitHub flow on Workers, with a dev environment

Date: 2026-12-01 · Branch: `build/workers-github-flow`

## Intent

Every push to `master` deploys agendalila.com straight to production today, through
the Cloudflare Pages Git integration, and nothing on GitHub stops a direct push to
`master`. There is no stable place to see a change running on Cloudflare before
owners do.

This change adopts the flow of a sibling project, `Owl-Securiy/owlyon-landing`
(its `docs/contributing.md` and `docs/superpowers/specs/2026-11-26-landing-github-flow-design.md`):
**local → pull request → `master` deploys dev → a manual Action promotes the same
commit to prod.** It moves the landing from Pages to two Cloudflare Workers, as
Owlyon runs and as Cloudflare recommends for new projects ("For new static and
full-stack web projects, Cloudflare recommends Cloudflare Workers",
[Pages commands](https://developers.cloudflare.com/workers/wrangler/commands/pages/)).

## Goals

- `master` changes only through a pull request whose CI check passed, squash-merged,
  with the branch deleted after merge. Nobody can bypass this, admins included.
- Every merge to `master` deploys a **dev** Worker on `workers.dev`, with its own
  D1 database and its own secrets, so test leads never reach the real table.
- **Prod** changes only when someone runs "Deploy prod" by hand, and it ships
  exactly the commit dev runs, proven to be on `master`.
- `git log landing-prod..master` shows what the next promotion would ship.
- The form runs locally in Cloudflare's own runtime before a pull request opens.

## Non-goals

- **No per-pull-request previews** (user decision, 2026-12-01). A change reaches a
  real Cloudflare environment only after merging, on dev, and is checked there
  before promotion.
- The site's content and look: unchanged. The lead form's contract (fields, table,
  endpoint `/api/request-invite`) is unchanged (`architecture.md` § Contracts).
- Renaming `master` to `main`.
- Owlyon's Claude Code hooks (this repo's AI setup is rules only).

## Anti-goals

It fails, even if every check passes, if:

- agendalila.com is down or serves a different site at any moment of the rollout,
  beyond the minutes a Custom Domain move takes;
- a lead submitted on agendalila.com is lost, or lands in the dev database;
- a deploy can be triggered from a branch other than `master`, or prod can run a
  commit dev never ran;
- a Cloudflare token reaches a workflow running pull-request code.

## Approaches

Chosen in conversation, in order:

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Owlyon's flow:** CI on the PR, `master` deploys dev, prod promoted by hand | Two deploy workflows, GitHub Environments, a Cloudflare token | **Chosen** |
| B | GitHub settings only, keep Pages' automatic deploys | Merge still means "live"; no stable dev | Rejected: misses the goal |
| A1 | **Owlyon's flow on Workers**: two Workers, SHA-tagged versions | One production cutover (move agendalila.com to the prod Worker) | **Chosen** |
| A2 | Owlyon's flow on Pages (`wrangler pages deploy --branch`) | No domain move, but Pages' docs leave open whether a branch alias stays pinned, how to read a deployment's commit, and per-environment secrets; previews and dev share bindings | Rejected |

## Design

### 1. Runtime: two Workers (`wrangler.jsonc`)

- The repository gains `wrangler.jsonc`, the single source of truth for both
  Workers' configuration (bindings, variables, compatibility date). Secrets stay out of it.
- **Top level = prod:** Worker `agendalila-landing-prod`, `workers_dev: false`,
  Custom Domain `agendalila.com` (set in the dashboard, never by a deploy), D1
  binding `DB` → the existing database `agendalila-leads`.
- **`env.dev`:** Worker `agendalila-landing-dev`, `workers_dev: true`, D1 binding
  `DB` → a new database `agendalila-leads-dev` with `schema.sql` applied.
- `account_id` is pinned to the account that holds `agendalila-leads` (the owner
  supplies it).
- **Static site + function:** the Astro build (`dist/`) is served as the Workers'
  static assets. `functions/api/request-invite.js` stays as it is and is compiled
  into the Worker's script with `wrangler pages functions build`, as Cloudflare's
  [migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
  documents for a `functions/` folder. The compiled script never ships as a static asset.
- **Per-Worker secrets and variables:** each Worker has its own `RESEND_API_KEY`
  (a separate Resend key per Worker, like Owlyon's). `LEAD_NOTIFY_TO` and
  `LEAD_NOTIFY_FROM` stay unset on both Workers, as on Pages today, so the code's
  defaults apply: notifications go to `info@agendalila.com`, which a Cloudflare Email
  Routing rule forwards to the owner's Gmail (user decision, 2026-12-01; the owner
  confirms the rule in the dashboard). Dev's test leads reach the same inbox; only the
  owner can open dev.
- **Dev is private** (user decision, 2026-12-01): `agendalila-landing-dev`'s
  `workers.dev` URL sits behind Cloudflare Access (the Worker's dashboard setting
  for its `workers.dev` route), open only to the owner and whoever they add. No
  bots, no indexing, and no code or header that differs between dev and prod.
- **Unknown URLs return a real 404** (user decision, 2026-12-01). Pages falls back to
  `index.html` with a 200 for any unknown path today (checked with `curl`); the
  Workers get `assets.not_found_handling: "404-page"`, so unknown paths return a 404
  with the site's own `404.html`. The branded 404 page itself is built on
  `feat/rebrand`, in the new identity; until it lands, a 404 is Cloudflare's plain one.
  This is one of the two deliberate differences from today's site. The other:
  `/privacidad` redirects to `/privacidad/` with a 307, where Pages gives a 308.
- **Prod matches today's site otherwise:** before the cutover the owner reads from
  the Pages project's Production settings its variables (`LEAD_NOTIFY_TO`,
  `LEAD_NOTIFY_FROM`), compatibility date and flags, how `www` is handled, and any
  Cache Rule on the zone; `wrangler.jsonc` and the README reproduce them. The
  Pages project's Resend key stays valid until after the cutover.
- The function's and `schema.sql`'s comments that say "Pages project" are corrected.

### 2. Workflows (`.github/workflows/`)

Ported from Owlyon's, adapted to this build:

| File | Trigger | What it does |
|---|---|---|
| `ci.yml` | `pull_request` to `master` | `npm ci`, `npm run check`, `npm run format:check`, `npm run build`, the function compile, a Wrangler dry-run deploy of both environments, and the deploy-script tests. One job named `ci`: the ruleset's required check |
| `deploy-dev.yml` | `push` to `master`, `workflow_dispatch` | Refuses any ref other than `refs/heads/master`; builds; uploads a version of `agendalila-landing-dev` tagged with the commit SHA and deploys it at 100% |
| `deploy-prod.yml` | `workflow_dispatch` only | Refuses any ref but `master`; reads the SHA dev serves (refuses unless one SHA-tagged version serves 100%); proves that SHA is on `master`; checks it out, builds, deploys `agendalila-landing-prod` at 100%; moves the Git tag `landing-prod` to it |

- Scripts `scripts/deploy-version.sh` and `scripts/promote-version.sh`, ported from
  Owlyon's, with their bash tests under `scripts/tests/`, run in CI.
- **Creating a Worker** (my call): Cloudflare's docs never say a version upload can
  create a Worker that doesn't exist yet, and Owlyon's prod Worker already existed.
  So `deploy-version.sh` checks whether the Worker exists. If it doesn't, the first
  deploy uses `wrangler deploy` with the commit SHA as its tag; every later deploy
  uses `versions upload` then `versions deploy`. Either way the Worker serves one
  SHA-tagged version, which is what Deploy prod reads.
- Actions pinned to full commit SHAs. `permissions: contents: read` everywhere
  except the tag job (`contents: write`). Prod never cancels an in-flight run.
- The Cloudflare token is only read by `deploy-dev.yml` and `deploy-prod.yml`,
  which run only on `master`, through GitHub Environments limited to `master`.

### 3. Local development

- `npm run dev`: Astro dev server, as today (no form).
- **`npm run dev:full`** (new): builds, compiles the function and runs
  `wrangler dev` against a **local** D1 (Miniflare state under `.wrangler/`, with
  `schema.sql` applied locally) and secrets from `.dev.vars` (already git-ignored).
  This is where a change under `functions/` is exercised before its pull request.
- `.wrangler/` is added to `.gitignore`.

### 4. GitHub settings (the owner applies each, with the plan's exact steps)

- **Environments** `dev` and `prod`, each holding `CLOUDFLARE_API_TOKEN`;
  deployment branches limited to `master`; administrator bypass off.
- **Ruleset on `master`** (`~DEFAULT_BRANCH`): restrict deletions; block force
  pushes; require a pull request (0 approvals; allowed merge method **squash
  only**, per `git.md`); required status check `ci`, branch up to date; empty bypass list.
- **Settings → General → Pull Requests:** squash merging only (merge commits and
  rebase merging off); "Automatically delete head branches" on.
- **Cloudflare token** for the Environments: a user token scoped to the one
  account, with the permissions Wrangler needs to upload and deploy Worker
  versions with a D1 binding, and to read deployments (the plan states the exact
  set, checked against Cloudflare's docs).

### 5. Rollout order (production stays served at every step)

1. Approve this design; plan; audit.
2. Owner reads the Pages Production inventory (§1) into the plan's checklist;
   creates `agendalila-leads-dev` (schema applied), the Cloudflare token, and the
   two GitHub Environments.
3. Merge the workflow pull request. Pages still serves agendalila.com and still
   deploys `master` there; the merge also triggers the first **Deploy dev**,
   which creates `agendalila-landing-dev`. Owner turns on Cloudflare Access for
   its `workers.dev` URL, sets its `RESEND_API_KEY`, re-runs Deploy dev so dev
   serves a tagged version, submits a test lead on dev and sees it in
   `agendalila-leads-dev`.
4. Turn on the ruleset (the check `ci` now exists) and the merge settings.
5. First **Deploy prod**: creates `agendalila-landing-prod` with no route
   (`workers_dev: false`, so it has no public URL). Owner sets its
   `RESEND_API_KEY`, then, to check it, turns its `workers.dev` URL on in the
   dashboard, confirms it serves the same site and the form saves to
   `agendalila-leads` (the test row is deleted afterwards), and turns the URL off
   again.
6. **Cutover:** optionally first, a temporary Worker Route `agendalila.com/*` tests
   the prod Worker with production traffic (Cloudflare's migration guide). Then, in
   this order: remove `agendalila.com` from the Pages project's Custom Domains,
   **delete its DNS record** (the dashboard cannot add a Worker Custom Domain on a
   hostname that still has a CNAME), add it to `agendalila-landing-prod` as a Custom
   Domain. The gap between the last two is the only downtime. Check agendalila.com
   serves the Worker (`/`, `/privacidad` → 307 `/privacidad/`, an unknown path →
   404); submit a real test lead; see it in `agendalila-leads`. Rollback: remove the
   Worker Custom Domain and re-add the domain to Pages. (`www` returns 404 today, so
   nothing moves for it.)
7. Pause the Pages project's automatic deployments (production and previews
   "None"). Keep the project for 30 days as a rollback (re-attach the domain), then
   delete it.

### 6. Documents that change

- `README.md` § Deployment and § Operations rewritten for the two Workers: the
  environments table, the flow, common operations (what prod runs, re-tag dev after
  a secret change, roll back by revert + promote, never deploy by hand), secrets
  and where they live, token rotation; its troubleshooting entries that depend on
  Pages (the edge-cached HTML note) are rewritten from the zone's actual rules or
  removed. `README.md` stays the home for how to
  deploy and operate (`documentation.md`); there is no separate contributing file.
- `.claude/rules/git.md`: § Branches no longer promises a preview URL per branch;
  § Pull requests asks for local `dev:full` evidence for `functions/` changes and
  the dev check after merge; § Merging names the ruleset.
- `.claude/rules/methodology.md` step 6: a change under `functions/` is exercised
  with `npm run dev:full` before the pull request, and on dev after merge, before
  promotion.
- `.claude/rules/architecture.md` § Layers: `functions/` runs as part of the
  Worker; `wrangler.jsonc` and `scripts/` get rows; secrets in Worker secrets.
- `docs/adr/` gains a record of the move to Workers and the dev/prod flow (number
  after the rebrand's `0001`, whichever lands first).
- `CLAUDE.md` keeps routing; its line about `app.agendalila.com`/booking pages stays.

## Constraints

- Every Cloudflare and GitHub settings change is the owner's, step by step; the
  plan gives exact steps and the session never makes them on its own.
- `master` stays deployable at every step, and agendalila.com is never without a
  working deploy path.
- No new npm dependency beyond `wrangler` (already a dev dependency).
- The rebrand branch (`feat/rebrand`) is independent: this change lands first, so
  the rebrand is the first change to ride the new pipeline (my call). Overlapping
  files (`README.md`, `architecture.md`, `git.md`, `docs/adr/`) are reconciled when
  the second of the two merges.

## Left to the builder

- Exact Wrangler flags and output parsing for Worker versions (Owlyon's scripts are
  the starting point; verify against Wrangler's docs for the installed version).
- Where the compiled function goes (outside the asset directory), and the
  `wrangler.jsonc` keys that wire it (`main`, `assets.directory`, `assets.binding`).
- Node version for CI (match the version the site builds with locally).
- How `dev:full` applies the schema to the local D1 idempotently.
