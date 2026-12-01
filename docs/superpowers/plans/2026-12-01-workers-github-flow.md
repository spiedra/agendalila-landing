# Workers GitHub-flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the landing from Cloudflare Pages to two Workers (dev, prod) with
Owlyon's flow: CI on every pull request, `master` deploys dev, a manual Action
promotes dev's exact commit to prod.

**Architecture:** One `wrangler.jsonc` defines prod (top level) and `env.dev`. The
Astro build is the Workers' static assets; `functions/` is compiled into the
Worker script with `wrangler pages functions build`. Bash scripts upload and promote
SHA-tagged Worker versions; three workflows call them. Every Cloudflare or GitHub
setting is the owner's, applied from this plan's owner checklist.

**Tech Stack:** Astro 5 (static), Wrangler 4.86 (installed), Cloudflare Workers +
static assets + D1, GitHub Actions, bash.

**Spec:** [`docs/superpowers/specs/2026-12-01-workers-github-flow-design.md`](../specs/2026-12-01-workers-github-flow-design.md).
Reference implementation: `Owl-Securiy/owlyon-landing` — read with
`gh api repos/Owl-Securiy/owlyon-landing/contents/<path> --jq .content | base64 -d`
(`.github/workflows/*.yml`, `scripts/*.sh`, `scripts/tests/`, `docs/contributing.md`).

## Global Constraints

- Worker names: prod `agendalila-landing-prod` (top level, `workers_dev: false`),
  dev `agendalila-landing-dev` (`env.dev`, `workers_dev: true`).
- D1 binding `DB`: prod → `agendalila-leads`, dev → `agendalila-leads-dev`.
- Secrets are never in the repository: `RESEND_API_KEY` is a Worker secret per Worker;
  `CLOUDFLARE_API_TOKEN` lives only in GitHub Environments `dev` and `prod`.
- Deploy workflows run only from `refs/heads/master`; the token never reaches a
  `pull_request` workflow.
- Tag of what prod runs: Git tag `landing-prod`. Worker versions are tagged with the
  full 40-character commit SHA.
- CI's job is named `ci` (the ruleset's required check).
- Node 22 in CI (the version the site builds with locally, v22.23.5).
- No npm dependency beyond `wrangler` (already a dev dependency).
- The lead form's contract is untouched: `functions/api/request-invite.js`'s logic,
  `FIELDS`, the `leads` table.
- Actions pinned to full commit SHAs (take Owlyon's pins).
- Commits follow `git.md` (Angular, body with why, no "and" in a summary, no tool
  trailer); files follow `documentation.md` (header comment saying what it owns).
- The session never changes Cloudflare or GitHub settings itself; it prepares exact
  owner steps and verifies them read-only afterwards.

## Review Focus

1. **The prod Worker serves `/api/request-invite` and the static site at once.** A
   compiled Pages-Functions worker must fall through to `env.ASSETS` for every other
   path, including 404s. Test in Task 2 (checks (a)–(c), the first run that serves both).
2. **First deploy to a Worker that doesn't exist yet.** `deploy-version.sh` must take
   the `wrangler deploy` path, tag it, and leave one SHA-tagged version at 100%. Test
   in Task 3 (stubbed Wrangler).
3. **Promote refuses anything but a clean dev state:** untagged version (after a
   secret change), a split deployment, a SHA not on `master`, a run from another
   branch. Tests in Task 3; workflow guards in Task 4.
4. **The compiled function never ships as a public asset.** The worker bundle must sit
   outside `dist/`. Test in Task 1.
5. **Local `dev:full` never touches a remote database.** It uses `--local` D1 state
   only. Test in Task 2.

---

### Task 0 (owner): facts the configuration needs

Not code. The controller asks the owner for each item and records the answers in the
ledger; Task 1 cannot be completed without 1–3.

0. **Log Wrangler in to the AgendaLila Cloudflare account first.** This machine's
   login is Owlyon's (`owlyon-app`, `owlyon-target`), and other sessions use it: ask
   them before switching, and switch back afterwards. Confirm with
   `npx wrangler d1 list` that `agendalila-leads` is listed before copying any id.
1. Cloudflare `account_id` that holds `agendalila-leads` (`npx wrangler whoami`).
2. `database_id` of `agendalila-leads` (`npx wrangler d1 list`).
   Also run `npx wrangler d1 execute agendalila-leads --remote --command "PRAGMA table_info(leads)"`
   and confirm the live columns match `schema.sql`.
3. Create `agendalila-leads-dev` (`npx wrangler d1 create agendalila-leads-dev`),
   apply `schema.sql` to it (`npx wrangler d1 execute agendalila-leads-dev --remote
   --file=./schema.sql`), and give its `database_id`.
4. Pages Production inventory (spec § 1): values of `LEAD_NOTIFY_TO` and
   `LEAD_NOTIFY_FROM` if set, compatibility date and flags, how `www` is handled, any
   Cache Rule on the zone.

---

### Task 1: The two Workers' runtime

**Files:**
- Create: `wrangler.jsonc`
- Modify: `package.json` (scripts), `.gitignore`, `functions/api/request-invite.js`
  (header comment only), `schema.sql` (header comment only)

**Interfaces:**
- Consumes: Task 0 items 1–4.
- Produces: `npm run build:worker` (Astro build, then `wrangler pages functions build
  --outdir=.worker` from the repo root; output `.worker/index.js`); `wrangler.jsonc`
  with `main: ".worker/index.js"`, `assets: { directory: "./dist", binding: "ASSETS",
  not_found_handling: "404-page" }`, `observability: { enabled: true }`, explicit
  `name` at the top level and in `env.dev` (Wrangler would otherwise name dev
  `agendalila-landing-prod-dev`),
  `compatibility_date` from Task 0 (or the build date if Pages had none), top-level
  prod and `env.dev` (non-inheritable keys — `d1_databases`, `vars` — repeated in
  `env.dev`), `account_id` pinned. `.worker/` and `.wrangler/` git-ignored. If Task 0
  finds Pages compatibility flags, pass `--compatibility-date`/`--compatibility-flags`
  to `pages functions build` too (the compiled bundle ignores the Wrangler config's).

- [ ] **Step 1: Write the checks**
  (a) `npm run build:worker && test -f .worker/index.js && test -z "$(find dist -name '*.js' -not -path 'dist/_astro/*')"`
  (the compiled function exists and no JavaScript outside Astro's own bundles ships as an asset);
  (b) `npx wrangler deploy --dry-run --outdir .wrangler/dry-prod` and
  `npx wrangler deploy --dry-run --env dev --outdir .wrangler/dry-dev` both exit 0 and
  their output lists binding `DB` with the right `database_name` per environment and
  the Worker name (`agendalila-landing-prod`, `agendalila-landing-dev`); prod runs with
  `--env ""` to silence the multiple-environments warning;
  (b2) the `database_id` in `wrangler.jsonc` for prod equals
  `npx wrangler d1 info agendalila-leads`'s (Task 0 login), so the config names the real table.
  (c) Run both; they fail (no `wrangler.jsonc`, no script).
- [ ] **Step 2: Implement** per Interfaces. Header comment at the top of
  `wrangler.jsonc` says what each environment is and that secrets are not here.
  Correct the Pages wording in `functions/api/request-invite.js` (lines 1, 4 and the
  "Requires" block), `schema.sql`'s header, `astro.config.mjs` (lines 5-6),
  `src/data/cta.ts` (line 4) and `src/components/FinalCta.astro` (the comment near line
  210): Worker secrets and bindings; schema applied to both databases.
- [ ] **Step 3: Run (a) and (b); confirm they pass.** Also `npm run check`,
  `npm run format:check`, `npm run build`.
- [ ] **Step 4: Commit** — `build: run the landing as two cloudflare workers`.

---

### Task 2: Local development with the form

**Files:**
- Modify: `package.json` (scripts)
- Create: `.dev.vars.example`

**Interfaces:**
- Consumes: `npm run build:worker`, `wrangler.jsonc` (Task 1).
- Produces: `.gitignore` gains `.dev.vars.*` and `!.dev.vars.example` (Wrangler
  prefers `.dev.vars.dev` under `--env dev`); `npm run db:local` — `wrangler d1 execute agendalila-leads-dev --local
  --env dev --file=./schema.sql` (idempotent: the schema uses `IF NOT EXISTS`);
  `npm run dev:full` — `npm run build:worker && npm run db:local && wrangler dev
  --env dev --port 8799` (a pinned port: another project's local server may hold the
  default); `.dev.vars.example` lists `RESEND_API_KEY=` with a comment that it stays
  empty locally (empty means no email is sent, which the function allows; a set key
  sends real email).

- [ ] **Step 1: Write the checks** (with `npm run dev:full` in the background):
  every check targets `http://127.0.0.1:8799` and asserts this site's own content:
  (a) `GET /` returns 200 and contains the hero `h1` text;
  (b) `GET /no-such-page` returns 404 and is not the home page (asset fallthrough with
  `not_found_handling`, not a function error); `GET /privacidad` → 307 `/privacidad/`;
  (c) `POST /api/request-invite` with all six fields returns 200 `{"ok":true}`, and
  `wrangler d1 execute agendalila-leads-dev --local --env dev --command "SELECT count(*) FROM leads"` shows one more row;
  (d) missing fields return 422 with the function's own JSON body (`{"error":"Faltan campos","missing":[…]}`);
  (e) the run touched no remote resource: `wrangler dev` logs show `local` D1 and
  `.wrangler/state` exists.
  Run them: they fail (no script).
- [ ] **Step 2: Implement** per Interfaces.
- [ ] **Step 3: Run (a)–(e); confirm they pass.** Stop the server.
- [ ] **Step 4: Commit** — `build: add a local run of the site and its form`.

---

### Task 3: Deploy and promote scripts, with tests

**Files:**
- Create: `scripts/deploy-version.sh`, `scripts/promote-version.sh`,
  `scripts/tests/deploy-version.test.sh`, `scripts/tests/promote-version.test.sh`,
  `scripts/tests/fixtures/` (JSON fixtures)

**Interfaces:**
- Produces:
  - `scripts/deploy-version.sh <dev|prod> <40-char sha>`: exits 2 with usage on bad
    arguments. If `npx wrangler deployments status [--env dev] --json` fails **and its
    output contains `[code: 10007]`** ("This Worker does not exist"), runs `npx wrangler deploy [--env dev] --tag <sha>
    --message <sha>`; otherwise `npx wrangler versions upload [--env dev] --tag <sha>
    --message <sha>` (version id parsed from `WRANGLER_OUTPUT_FILE_PATH`, as Owlyon's
    does) then `npx wrangler versions deploy <id>@100% [--env dev] --yes --message
    <sha>`. Dev only: `npx wrangler triggers deploy --env dev`. Prod never runs
    triggers deploy (it must not touch the Custom Domain).
  - `scripts/promote-version.sh <deployments-status.json> <version-view.json>`: prints
    dev's SHA or exits 2 with the reason — Owlyon's logic, unchanged except names.
  - Tests stub `npx` with a fake on `PATH` that records its arguments and replays
    fixture output.

- [ ] **Step 1: Write the tests**
  `promote-version.test.sh` (port Owlyon's cases): one version at 100% with a SHA tag
  → prints the SHA; two versions → refuses "gradual"; 100% but untagged → refuses
  "carries no commit SHA tag"; view of a different id → refuses; malformed JSON →
  refuses. `deploy-version.test.sh`: bad args → exit 2; Worker missing (stub prints code 10007) → calls
  `wrangler deploy --tag <sha>` and not `versions upload`; `deployments status` fails
  with any other error (auth, network) → exit 1 and **no** deploy of any kind; Worker present → calls
  `versions upload --tag <sha>` then `versions deploy <id>@100% --yes`; dev → also
  `triggers deploy --env dev`; prod → never `triggers deploy`; upload output without
  a version id → exit 1.
- [ ] **Step 2: Run both; they fail** (no scripts).
- [ ] **Step 3: Implement** both scripts (`set -euo pipefail`, header comment saying
  what it owns and its usage).
- [ ] **Step 4: Run both; all pass.**
- [ ] **Step 5: Commit** — `ci: add the scripts that deploy and promote worker versions`.

---

### Task 4: Workflows

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy-dev.yml`,
  `.github/workflows/deploy-prod.yml`

**Interfaces:**
- Consumes: `npm run build:worker` (Task 1), the two scripts (Task 3).
- Produces: job `ci`; Environments `dev`/`prod` referenced by name; tag `landing-prod`.

- [ ] **Step 1: Write the checks**
  (a) every workflow parses as YAML: `for f in .github/workflows/*.yml; do python -I -c "import sys,yaml; yaml.safe_load(open(sys.argv[1]))" "$f" || exit 1; done`
  (PyYAML 6.0.3 is installed on this machine; it is a local check only, not a project dependency);
  (b) `grep` assertions: `ci.yml` triggers only on `pull_request` to `master` and has
  `permissions: contents: read` and no `secrets.`; both deploy workflows refuse a ref
  other than `refs/heads/master` before any other step; `deploy-prod.yml` has only
  `workflow_dispatch` and `cancel-in-progress: false`; every `uses:` is pinned to a
  40-character SHA.
  Run them: fail (no files).
- [ ] **Step 2: Implement**, ported from Owlyon with: branch `master`; Node 22;
  `deploy-dev.yml` concurrency with `cancel-in-progress: false` (two quick merges queue
  instead of aborting a deploy mid-flight, which Owlyon's `true` allows);
  Deploy prod runs the scripts as they are at the promoted commit (stated in its header); `ci`
  steps `npm ci`, `npm run check`, `npm run format:check`, `npm run build:worker`,
  `npx wrangler deploy --dry-run` and `--env dev --dry-run` (no token needed),
  both script tests; deploy steps build with `npm run build:worker` and call
  `scripts/deploy-version.sh`; Deploy prod reads dev's SHA with `wrangler deployments
  status --env dev --json` and `wrangler versions view <id> --env dev --json`, proves
  it is on `master` (`git merge-base --is-ancestor`), checks it out, rebuilds, deploys
  prod, then the `tag` job moves `landing-prod`. Header comments state each
  workflow's contract as Owlyon's do.
- [ ] **Step 3: Run the checks; confirm they pass.**
- [ ] **Step 4: Commit, in two:** `ci: check every pull request` (`ci.yml`), then
  `ci: promote master through dev to prod` (the two deploy workflows).

---

### Task 5: Documents

**Files:**
- Modify: `README.md` (§ Stack, § Development, § Deployment, § Operations),
  `.claude/rules/git.md`, `.claude/rules/methodology.md`, `.claude/rules/architecture.md`
  (its `paths:` frontmatter also gains `wrangler.jsonc` and `scripts/**`),
  `.claude/rules/observability.md` (§ "Server (Pages Functions)" becomes the Worker; logs
  via `wrangler tail` and Workers Observability)
- Create: `docs/adr/0001-workers-and-the-dev-prod-flow.md`

- [ ] **Step 1: Write the assertion** that no document still describes Pages
  deploys: `! grep -rniE "\bpages\b|preview url|preview deployment|every pushed branch|pages\.dev" README.md CLAUDE.md .claude/rules src functions schema.sql astro.config.mjs | grep -v "src/pages"`
  (list matches first; each must be rewritten or justified).
- [ ] **Step 2: Rewrite** per the spec's § 6: the README's environments table
  (local / dev on `workers.dev` behind Access / prod on agendalila.com), the flow, the
  common operations (what prod runs: `git log -1 landing-prod`; "carries no commit SHA
  tag" → re-run Deploy dev; roll back = revert + promote; never deploy by hand),
  secrets and where each lives, token rotation, `dev:full`; troubleshooting rewritten
  from Task 0 item 4. `git.md` § Branches and § Pull requests (no preview URL; local
  `dev:full` evidence for `functions/` changes, dev check after merge), § Merging
  names the ruleset. `methodology.md` step 6 for `functions/`. `architecture.md`
  § Layers: `functions/` runs in the Worker, rows for `wrangler.jsonc` and `scripts/`,
  secrets in Worker secrets. ADR: context, decision, alternatives (spec's table),
  consequences. Dated 2026-12-01. It is `0001` because this branch lands before
  `feat/rebrand`, whose own ADR becomes `0002` when that branch is updated.
- [ ] **Step 3: Run the assertion; it passes.** `npm run format:check`.
- [ ] **Step 4: Commit**, one per document group: `docs: describe the workers
  deployment flow` (README, ADR), `docs: drop per-branch previews from the rules`
  (git.md, methodology.md, architecture.md).

---

### Task 6 (owner + controller): Rollout

The owner applies each step; the controller verifies it read-only and does not move to
the next step without the owner's yes. Order is the spec's § 5.

**A. Before the workflow pull request merges**

0. **Pages previews off, before the branch is pushed.** Pages project → Settings →
   Build → Branch control → *Preview branches* → **None**. The Pages Preview
   environment binds the prod D1 database, so a preview build of this branch could
   write to the real `leads` table, and the rules no longer promise per-branch
   previews. Production branch deployments stay on until step 7. Verify: the owner
   confirms the setting; once the branch is pushed, Pages → Deployments lists no
   preview build of it.
1. **Cloudflare token** (My Profile → API Tokens → Create Token → Custom): name
   `github-agendalila-landing-deploy`; account = the AgendaLila account only;
   permissions *Account → Workers Scripts → Edit* and *Account → Account Settings →
   Read* (Owlyon's set). If the first deploy rejects the D1 binding, add *Account → D1
   → Read* and record it. Verify: `curl -s -H "Authorization: Bearer <token>"
   https://api.cloudflare.com/client/v4/user/tokens/verify` returns `"status":"active"`
   (the owner runs it; the token never enters the chat).
2. **GitHub Environments** `dev` and `prod` (Settings → Environments → New): each holds
   secret `CLOUDFLARE_API_TOKEN`; *Deployment branches and tags* → *Selected branches*
   → `master`; *Allow administrators to bypass* off. Verify: `gh api
   repos/spiedra/agendalila-landing/environments --jq '.environments[] | {name,
   deployment_branch_policy}'` shows both with `custom_branch_policies: true`, and
   `gh api repos/spiedra/agendalila-landing/environments/dev/deployment-branch-policies
   --jq '.branch_policies[].name'` prints `master` (same for `prod`); `gh api
   repos/spiedra/agendalila-landing/environments/<env> --jq .can_admins_bypass` is
   `false` for `dev` and for `prod`; `gh secret list -R spiedra/agendalila-landing`
   prints nothing (no repository-level secrets).

**B. After it merges**

3. **Pages production survived the merge, and dev comes up.** First, Pages: Pages →
   Deployments shows the merge commit's production build succeeded; `curl -sI
   https://agendalila.com/` is 200; a test lead lands in `agendalila-leads` (then
   delete that row: `DELETE FROM leads WHERE id = '<id>'`). Then dev: the merge runs
   Deploy dev, which creates `agendalila-landing-dev`.
   Owner: Workers & Pages → `agendalila-landing-dev` → Settings → Domains & Routes →
   `workers.dev` → enable Cloudflare Access, with a policy allowing the owner's email;
   then `npx wrangler secret put RESEND_API_KEY --env dev`; then Actions → Deploy dev →
   Run workflow (re-tags dev after the secret change). Verify: unauthenticated `curl
   -sI <dev url>` is a redirect to Cloudflare Access (not 200); Deploy dev's log
   prints no version Preview URL, and if one appears, `curl -sI` of it does not
   answer 200 (expect 404, Preview URLs disabled); `npx wrangler deployments status
   --env dev --json` shows one version at 100%, and `npx wrangler versions view <id>
   --env dev --json | jq '.annotations["workers/tag"]'` is `master`'s SHA (the
   deployment status does not show the tag); a test lead on dev appears in `npx
   wrangler d1 execute agendalila-leads-dev --remote --env dev --command "SELECT
   count(*) FROM leads"`.
4. **Ruleset and merge settings** (the check `ci` has now run once). Settings → Rules →
   Rulesets → New branch ruleset: name `master`; enforcement *Active*; bypass list
   empty; target *Include default branch*; rules *Restrict deletions*, *Block force
   pushes*, *Require a pull request before merging* (0 approvals, allowed merge methods
   *Squash* only), *Require status checks to pass* → `ci`, *Require branches to be up to
   date before merging*. Settings → General → Pull Requests: only *Allow squash
   merging*; *Automatically delete head branches* on. Verify: `gh api
   repos/spiedra/agendalila-landing/rulesets` then the ruleset by id shows
   `deletion`, `non_fast_forward`, `pull_request` (`allowed_merge_methods: ["squash"]`),
   `required_status_checks` (`ci`, strict) and `bypass_actors: []`; `gh repo view
   --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed,deleteBranchOnMerge`
   is `true,false,false,true`.
5. **First Deploy prod** (Actions → Deploy prod → Run workflow on `master`): creates
   `agendalila-landing-prod` with no route. Owner: `npx wrangler secret put
   RESEND_API_KEY` (prod); re-run Deploy prod; to check it, Settings → Domains & Routes
   → `workers.dev` on; verify the site and a test lead in `agendalila-leads` (then delete
   that row: `DELETE FROM leads WHERE id = '<id>'`); `workers.dev` off again. Verify:
   `git ls-remote origin refs/tags/landing-prod` equals dev's SHA.
6. **Cutover** (spec § 5 step 6, in its order): optional temporary Worker Route; remove
   `agendalila.com` from the Pages project's Custom Domains; delete its DNS record;
   add it to `agendalila-landing-prod` (Settings → Domains & Routes → Add → Custom
   Domain). Verify: `curl -sI https://agendalila.com/` 200 from the Worker (response
   headers no longer Pages'), `/privacidad` 307 → `/privacidad/`, `/no-such-page` 404
   (Cloudflare's plain 404 until the rebrand adds `404.html`);
   a real test lead lands in `agendalila-leads`. Rollback: remove the Custom Domain,
   re-add the domain to Pages.
7. **Retire Pages:** Pages project → Settings → Build → Branch control: *Enable
   automatic production branch deployments* off (preview branches are *None* since
   step 0). Delete the
   project after 30 days; revoke its Resend key then.
