#!/usr/bin/env bash
# Prints the commit SHA the dev Worker (agendalila-landing-dev) serves, so
# deploy-prod.yml can promote exactly that commit. Reads the output of
# `wrangler deployments status --env dev --json` and of
# `wrangler versions view <id> --env dev --json`. Refuses (exit 2, with the
# reason on stderr) unless one version serves 100% and carries a full commit
# SHA tag.
#
#   promote-version.sh <deployments-status.json> <version-view.json>
set -euo pipefail

refuse() {
  echo "promote refused: $*" >&2
  exit 2
}

if [ $# -ne 2 ] || ! [ -f "$1" ] || ! [ -f "$2" ]; then
  refuse "usage: promote-version.sh <deployments-status.json> <version-view.json> (both existing files)"
fi
status_file="$1"
view_file="$2"

field() {
  local value
  if ! value="$(jq -j "$2" "$1" 2>&1)"; then
    refuse "cannot read $2 from $1: ${value}"
  fi
  printf '%s' "$value"
}

uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

[ "$(field "$status_file" '.versions | type')" = array ] \
  || refuse "the dev deployment status has no versions list (${status_file})"
count="$(field "$status_file" '.versions | length')"
[ "$count" = 1 ] \
  || refuse "dev serves ${count} versions (a gradual deployment); promote only when one version serves 100%"
[ "$(field "$status_file" '.versions[0].percentage == 100')" = true ] \
  || refuse "dev's one version serves $(field "$status_file" '.versions[0].percentage')%, not 100%"
version_id="$(field "$status_file" '.versions[0].version_id // ""')"
[[ "$version_id" =~ $uuid ]] \
  || refuse "the dev deployment names no valid version id (got '${version_id}')"

viewed_id="$(field "$view_file" '.id // ""')"
[ "$viewed_id" = "$version_id" ] \
  || refuse "the version view is of '${viewed_id}', not of ${version_id}, the version dev serves"

tag="$(field "$view_file" '.annotations["workers/tag"] // ""')"
[[ "$tag" =~ ^[0-9a-f]{40}$ ]] \
  || refuse "dev's version ${version_id} carries no commit SHA tag (got '${tag}'); re-run Deploy dev on master, then promote. A \`wrangler secret put\` creates an untagged version."

echo "$tag"
