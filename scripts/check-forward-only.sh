#!/usr/bin/env bash
# Enforces that a promotion only moves prod forward. Passes (exit 0) when the
# Git tag `landing-prod`, which names the commit prod runs, does not exist yet,
# names <sha> itself, or names an ancestor of <sha>. Refuses (exit 2, with the
# reason on stderr) when <sha> is older than the tag or on another line of
# history. Deploy prod runs it before deploying and again before moving the
# tag, so neither a re-run of an old Deploy dev (dev back on an older commit)
# nor a re-run of an old Deploy prod's tag job can roll prod or the tag back.
#
# Reads the tag from the Git repository it runs in, which needs full history
# and tags (actions/checkout with `fetch-depth: 0` fetches both); a shallow
# clone is refused, since ancestry cannot be proven in one.
#
#   check-forward-only.sh <full commit sha>
set -euo pipefail

refuse() {
  echo "promotion refused: $*" >&2
  exit 2
}

if [ $# -ne 1 ] || ! [[ "$1" =~ ^[0-9a-f]{40}$ ]]; then
  refuse "usage: check-forward-only.sh <full commit sha>"
fi
sha="$1"
tag_ref=refs/tags/landing-prod

[ "$(git rev-parse --is-shallow-repository 2>&1)" = false ] \
  || refuse "this clone is shallow or not a Git repository; ancestry cannot be proven"
git rev-parse --quiet --verify "${sha}^{commit}" >/dev/null \
  || refuse "commit ${sha} is not in this clone"

if ! git show-ref --verify --quiet "$tag_ref"; then
  echo "landing-prod does not exist yet; ${sha} is the first promotion"
  exit 0
fi
current="$(git rev-parse --quiet --verify "${tag_ref}^{commit}")" \
  || refuse "landing-prod names no commit in this clone"

if [ "$current" = "$sha" ]; then
  echo "landing-prod already names ${sha}"
  exit 0
fi
if git merge-base --is-ancestor "$current" "$sha"; then
  echo "${sha} is ahead of landing-prod (${current})"
  exit 0
fi
refuse "${sha} is not ahead of landing-prod (${current}), the commit prod runs; a promotion only moves forward. To roll back, revert on master and promote the revert."
