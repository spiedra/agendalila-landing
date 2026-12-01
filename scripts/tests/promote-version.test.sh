#!/usr/bin/env bash
# Tests scripts/promote-version.sh, which reads the commit SHA the dev Worker
# serves, against the JSON fixtures in scripts/tests/fixtures/promote-version/
# (shapes of `wrangler deployments status --json` and
# `wrangler versions view <id> --json`). Needs bash and jq; no network.
#
#   bash scripts/tests/promote-version.test.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
script="${here}/../promote-version.sh"
fixtures="${here}/fixtures/promote-version"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

fail() { echo "FAIL: $*" >&2; exit 1; }

# Runs the script; sets OUT (stdout), ERR (stderr) and RC.
run() {
  set +e
  OUT="$(bash "$script" "$@" 2>"$work/err")"
  RC=$?
  set -e
  ERR="$(cat "$work/err")"
}

refused() { # $1 = case name: the last run exits 2, prints no SHA, says why
  [ "$RC" = 2 ] || fail "${1}: must exit 2, got ${RC}: ${OUT} ${ERR}"
  [ -z "$OUT" ] || fail "${1}: a refusal must print no SHA: ${OUT}"
  [ -n "$ERR" ] || fail "${1}: a refusal must say why"
}

# --- prints_sha_of_single_tagged_version ---
run "${fixtures}/deployments-status.json" "${fixtures}/version-view.json"
[ "$RC" = 0 ] || fail "tagged version: rc ${RC}: ${ERR}"
[ "$OUT" = 0123456789abcdef0123456789abcdef01234567 ] \
  || fail "tagged version: expected the tag SHA, got '${OUT}'"
echo "ok - prints_sha_of_single_tagged_version"

# --- refuses_untagged_version (e.g. after `wrangler secret put`) ---
run "${fixtures}/deployments-status.json" "${fixtures}/version-view-untagged.json"
refused refuses_untagged_version
[[ "$ERR" == *"carries no commit SHA tag"* ]] || fail "untagged: unexpected reason: ${ERR}"
echo "ok - refuses_untagged_version"

# --- refuses_gradual_split ---
run "${fixtures}/deployments-status-split.json" "${fixtures}/version-view.json"
refused refuses_gradual_split
[[ "$ERR" == *"gradual deployment"* ]] || fail "split: unexpected reason: ${ERR}"
echo "ok - refuses_gradual_split"

# --- refuses_one_version_below_100_percent ---
run "${fixtures}/deployments-status-partial.json" "${fixtures}/version-view.json"
refused refuses_one_version_below_100_percent
[[ "$ERR" == *"serves 90%, not 100%"* ]] || fail "partial: unexpected reason: ${ERR}"
echo "ok - refuses_one_version_below_100_percent"

# --- refuses_invalid_version_id ---
run "${fixtures}/deployments-status-bad-id.json" "${fixtures}/version-view.json"
refused refuses_invalid_version_id
[[ "$ERR" == *"no valid version id (got 'not-a-version-id')"* ]] \
  || fail "invalid id: unexpected reason: ${ERR}"
echo "ok - refuses_invalid_version_id"

# --- refuses_versions_that_are_not_a_list ---
run "${fixtures}/deployments-status-no-list.json" "${fixtures}/version-view.json"
refused refuses_versions_that_are_not_a_list
[[ "$ERR" == *"no versions list"* ]] || fail "no list: unexpected reason: ${ERR}"
echo "ok - refuses_versions_that_are_not_a_list"

# --- refuses_short_sha_tag ---
run "${fixtures}/deployments-status.json" "${fixtures}/version-view-short-tag.json"
refused refuses_short_sha_tag
[[ "$ERR" == *"carries no commit SHA tag (got '0123456')"* ]] \
  || fail "short tag: unexpected reason: ${ERR}"
echo "ok - refuses_short_sha_tag"

# --- refuses_view_of_another_version ---
run "${fixtures}/deployments-status.json" "${fixtures}/version-view-other.json"
refused refuses_view_of_another_version
[[ "$ERR" == *"not of 11111111-2222-3333-4444-555555555555"* ]] \
  || fail "other version: unexpected reason: ${ERR}"
echo "ok - refuses_view_of_another_version"

# --- refuses_malformed_json ---
run "${fixtures}/malformed.json" "${fixtures}/version-view.json"
refused refuses_malformed_json
[[ "$ERR" == *"cannot read"* ]] || fail "malformed: unexpected reason: ${ERR}"
echo "ok - refuses_malformed_json"

# --- refuses_missing_file ---
run "${fixtures}/deployments-status.json" "${work}/does-not-exist.json"
refused refuses_missing_file
echo "ok - refuses_missing_file"

echo "all promote-version tests passed"
