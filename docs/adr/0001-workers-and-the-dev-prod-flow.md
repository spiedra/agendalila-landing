# 0001. Two Cloudflare Workers, with master deploying dev and prod promoted by hand

Date: 2026-12-01 · Status: accepted

## Context

Until this decision the landing ran on Cloudflare Pages, connected to GitHub: every
push to `master` deployed agendalila.com straight to production, and nothing on
GitHub stopped a direct push to `master`. There was no stable place to see a change
running on Cloudflare before owners did. Pages gave each branch a preview URL, but
its Preview environment bound `DB` to the production database, so a form test on a
preview wrote to the real `leads` table.

A sibling project, `Owl-Securiy/owlyon-landing`, already ships a landing with a
GitHub flow on two Workers. Cloudflare recommends Workers for new static and
full-stack projects
([Pages commands](https://developers.cloudflare.com/workers/wrangler/commands/pages/)).

The full design is the spec,
[`2026-12-01-workers-github-flow-design.md`](../superpowers/specs/2026-12-01-workers-github-flow-design.md).

## Decision

Adopt Owlyon's flow on two Workers: local → pull request → `master` deploys dev →
a manual Action promotes the same commit to prod.

- One `wrangler.jsonc` defines both Workers: prod (`agendalila-landing-prod`,
  Custom Domain agendalila.com, D1 `agendalila-leads`) at the top level, dev
  (`agendalila-landing-dev`, `workers.dev` behind Cloudflare Access, D1
  `agendalila-leads-dev`) under `env.dev`. The Astro build is their static assets;
  `functions/` is compiled into the Worker script, as Cloudflare's
  [migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
  documents.
- `master` changes only through a pull request whose check `ci` passed, squash
  merged, with no bypass.
- Every merge deploys dev as a Worker version tagged with its commit SHA. Deploy
  prod, run by hand, reads that tag, proves the commit is on `master`, ships it to
  prod and moves the Git tag `landing-prod` to it.
- The Cloudflare token lives only in the GitHub Environments `dev` and `prod`, which
  release it only to `master`. A `pull_request` workflow never sees it.
- `npm run dev:full` runs the site and the form locally in Cloudflare's runtime,
  against a local D1.

## Alternatives

| Approach                                                                 | Trade-off                                                                                                                                                                       | Outcome                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Owlyon's flow: CI on the PR, `master` deploys dev, prod promoted by hand | Two deploy workflows, GitHub Environments, a Cloudflare token                                                                                                                   | Chosen                    |
| GitHub settings only, keeping Pages' automatic deploys                   | Merging still means "live"; no stable dev                                                                                                                                       | Rejected: misses the goal |
| Owlyon's flow on Workers: two Workers, SHA-tagged versions               | One production cutover (agendalila.com moves to the prod Worker)                                                                                                                | Chosen                    |
| Owlyon's flow on Pages (`wrangler pages deploy --branch`)                | No domain move, but Pages' docs leave open whether a branch alias stays pinned, how to read a deployment's commit, and per-environment secrets; previews and dev share bindings | Rejected                  |

## Consequences

- No per-pull-request previews (the user's decision, 2026-12-01). A change first runs
  on Cloudflare on dev, after it merges, and is checked there before promotion.
  Before the pull request, a change under `functions/` runs in `npm run dev:full`.
- Production moves once: agendalila.com goes from the Pages project to the prod
  Worker's Custom Domain, with a gap of minutes between deleting the old DNS record
  and adding the domain. The Pages project is kept, with automatic deploys off, as a
  rollback for 30 days, then deleted.
- Two deliberate differences from the Pages site:
  - Unknown URLs return a real 404 (`assets.not_found_handling: "404-page"`), where
    Pages answered 200 with `index.html`. The branded 404 page comes with the
    rebrand; until it lands, the 404 is Cloudflare's plain one.
  - `/privacidad` redirects to `/privacidad/` with a 307, where Pages gave a 308.
- Test leads land in `agendalila-leads-dev`, never in the real table. Notifications
  from both Workers reach the same inbox.
- The account id is pinned in `wrangler.jsonc`. A login can see more than one
  account, and Wrangler's `[code: 10007]` means both "this Worker does not exist" and
  "wrong account or name". The deploy script creates the Worker on that code, so
  without the pin a deploy to the wrong account would create a fresh Worker there.
- A secret change, a dashboard rollback or a deploy by hand leaves dev serving an
  untagged version, which Deploy prod refuses until Deploy dev runs again.
- The rules change with it: `git.md` (no preview URL, the `master` ruleset),
  `methodology.md` (how a `functions/` change is verified), `architecture.md` and
  `observability.md` (the function runs in the Worker).
