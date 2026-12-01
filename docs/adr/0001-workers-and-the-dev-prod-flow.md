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

- One `wrangler.jsonc` defines both Workers, each with its own D1 database and
  secrets, so test leads never reach the real table. The Astro build is their static
  assets; `functions/` is compiled into the Worker script, as Cloudflare's
  [migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
  documents. The Workers, databases and URLs: `README.md` § Deployment.
- `master` changes only through a pull request whose check `ci` passed, squash
  merged, with no bypass.
- Every merge deploys dev as a Worker version tagged with its commit SHA, and prod
  only ever receives a commit dev ran, so a commit's SHA says what each environment
  runs.
- The Cloudflare token lives only in GitHub Environments that release it to
  `master`, so no pull request's code can deploy.
- `npm run dev:full` runs the form locally in Cloudflare's runtime, so a change to it
  is exercised before review without a per-branch deployment.

How it is operated: `README.md` § Deployment and § Operations.

## Alternatives

Two questions were decided, in order: the flow, then the platform it runs on.

**Flow**

| Approach                                                                 | Trade-off                                                     | Outcome                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------- |
| Owlyon's flow: CI on the PR, `master` deploys dev, prod promoted by hand | Two deploy workflows, GitHub Environments, a Cloudflare token | Chosen                    |
| GitHub settings only, keeping Pages' automatic deploys                   | Merging still means "live"; no stable dev                     | Rejected: misses the goal |

**Platform**

| Approach                                     | Trade-off                                                                                                                                                                       | Outcome  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Two Workers, SHA-tagged versions             | One production cutover (agendalila.com moves to the prod Worker)                                                                                                                | Chosen   |
| Pages, with `wrangler pages deploy --branch` | No domain move, but Pages' docs leave open whether a branch alias stays pinned, how to read a deployment's commit, and per-environment secrets; previews and dev share bindings | Rejected |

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
- Test leads land in dev's own database, never in the real table. Notifications
  from both Workers reach the same inbox.
- The account id is pinned in `wrangler.jsonc`: a login can see more than one
  account, and a deploy aimed at the wrong one would create a stray Worker there
  instead of failing (`README.md` § Troubleshooting).
- Prod can only promote a tagged dev version, so anything that changes dev outside
  Deploy dev has to be followed by Deploy dev (`README.md` § Common operations).
- The rules change with it: `git.md` (no preview URL; squash only, under the
  `master` ruleset, so its exception for a branch merged with its commits intact
  goes, since the ruleset allows no other merge method), `methodology.md` (how a
  `functions/` change is verified), `architecture.md` and `observability.md` (the
  function runs in the Worker).
