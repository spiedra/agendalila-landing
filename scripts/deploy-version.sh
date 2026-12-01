#!/usr/bin/env bash
# Ships the built Worker as a version tagged with its commit SHA, serving 100%.
# `dev` is the env.dev Worker (agendalila-landing-dev); `prod` is the top-level
# Worker (agendalila-landing-prod), targeted with `--env ""` so Wrangler never
# guesses the environment.
#
# A Worker that does not exist yet (Wrangler's `[code: 10007]`) is created with
# `wrangler deploy --tag <sha>`, since a version upload is not documented to
# create one. Every later deploy is `versions upload --tag <sha>` then
# `versions deploy <id>@100%`. Any other failure to read the Worker's
# deployments (auth, network) stops before anything is deployed.
#
# Only dev runs `wrangler triggers deploy`, to enable its workers.dev URL; prod
# never does, so it cannot touch the agendalila.com Custom Domain set in the
# dashboard.
#
# Wrangler runs as `npx --no-install wrangler`: the project's own Wrangler,
# installed by `npm ci`, or a failure, never another version downloaded on the
# spot. Failures are reported as GitHub `::error::` annotations on stdout, the
# channel GitHub reads workflow commands from.
#
#   deploy-version.sh <dev|prod> <full commit sha>
set -euo pipefail

if [ $# -ne 2 ] || ! [[ "$1" =~ ^(dev|prod)$ ]] || ! [[ "$2" =~ ^[0-9a-f]{40}$ ]]; then
  echo "usage: deploy-version.sh <dev|prod> <full commit sha>" >&2
  exit 2
fi
env_name="$1"
sha="$2"

if [ "$env_name" = dev ]; then
  env_args=(--env dev)
else
  env_args=(--env "")
fi

# fd 3 is the script's stdout, for annotations written from inside a command
# substitution, whose own stdout is captured.
exec 3>&1

output_file="$(mktemp)"
trap 'rm -f "$output_file"' EXIT

# Prints the version id from the Wrangler output record of type $1, or exits 1.
read_version_id() {
  local record_type="$1" version_id
  if ! version_id="$(jq -j --arg type "$record_type" \
    'select(.type == $type) | .version_id // ""' "$output_file" 2>&1)"; then
    echo "::error::cannot parse Wrangler's output record: ${version_id}" >&3
    exit 1
  fi
  if ! [[ "$version_id" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]]; then
    echo "::error::wrangler ${record_type} reported no version id (got '${version_id}')" >&3
    exit 1
  fi
  printf '%s' "$version_id"
}

if status_output="$(npx --no-install wrangler deployments status "${env_args[@]}" --json 2>&1)"; then
  WRANGLER_OUTPUT_FILE_PATH="$output_file" \
    npx --no-install wrangler versions upload "${env_args[@]}" --tag "$sha" --message "$sha"
  version_id="$(read_version_id version-upload)"
  echo ">> uploaded version ${version_id} of ${sha} to ${env_name}"
  npx --no-install wrangler versions deploy "${version_id}@100%" "${env_args[@]}" --yes --message "$sha"
elif [[ "$status_output" == *"[code: 10007]"* ]]; then
  echo ">> the ${env_name} Worker does not exist yet; creating it with ${sha}"
  WRANGLER_OUTPUT_FILE_PATH="$output_file" \
    npx --no-install wrangler deploy "${env_args[@]}" --tag "$sha" --message "$sha"
  version_id="$(read_version_id deploy)"
else
  echo "${status_output}" >&2
  echo "::error::cannot read the ${env_name} Worker's deployments; nothing was deployed"
  exit 1
fi

if [ "$env_name" = dev ]; then
  npx --no-install wrangler triggers deploy --env dev
fi
echo ">> ${env_name} serves ${version_id} (${sha}) at 100%"
