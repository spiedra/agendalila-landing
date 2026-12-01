#!/usr/bin/env bash
# Tests scripts/deploy-version.sh, which ships a Worker version tagged with its
# commit SHA, against a fake `npx` placed first on PATH: the fake records every
# call's arguments and replays Wrangler's output from the fixtures in
# scripts/tests/fixtures/deploy-version/. It never runs Wrangler or reaches the
# network. Needs bash and jq.
#
#   bash scripts/tests/deploy-version.test.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
script="${here}/../deploy-version.sh"
fixtures="${here}/fixtures/deploy-version"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

sha=0123456789abcdef0123456789abcdef01234567
version_id=aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee

# The fake `npx`. Each call appends one line to $STUB_CALLS: its arguments
# joined by spaces, an empty argument written as "". A call without
# `--no-install` first fails, as it could download another Wrangler.
# `deployments status` answers as $STUB_STATUS says (present | missing | auth |
# network); `versions upload` fails when $STUB_UPLOAD is `fail`; it and
# `deploy` otherwise copy $STUB_OUTPUT into the file Wrangler writes its output
# records to, and fail if the script did not name one.
mkdir -p "$work/bin"
cat >"$work/bin/npx" <<'STUB'
#!/usr/bin/env bash
line=""
for arg in "$@"; do
  if [ -z "$arg" ]; then arg='""'; fi
  line="${line:+$line }$arg"
done
echo "$line" >>"$STUB_CALLS"
[ "$1" = --no-install ] || { echo "stub: npx called without --no-install" >&2; exit 97; }
shift
case "$1 $2 ${3:-}" in
  "wrangler deployments status")
    case "$STUB_STATUS" in
      present) cat "$STUB_FIXTURES/status-present.json"; exit 0 ;;
      missing) cat "$STUB_FIXTURES/status-missing.txt" >&2; exit 1 ;;
      auth) cat "$STUB_FIXTURES/status-auth.txt" >&2; exit 1 ;;
      network) cat "$STUB_FIXTURES/status-network.txt" >&2; exit 1 ;;
    esac
    echo "stub: unknown STUB_STATUS '$STUB_STATUS'" >&2; exit 99 ;;
  "wrangler versions upload" | "wrangler deploy "*)
    if [ "$1 $2" = "wrangler versions" ] && [ "${STUB_UPLOAD:-}" = fail ]; then
      echo "✘ [ERROR] A request to the Cloudflare API failed." >&2; exit 1
    fi
    [ -n "${WRANGLER_OUTPUT_FILE_PATH:-}" ] || { echo "stub: no WRANGLER_OUTPUT_FILE_PATH" >&2; exit 98; }
    cp "$STUB_OUTPUT" "$WRANGLER_OUTPUT_FILE_PATH" ;;
esac
exit 0
STUB
chmod +x "$work/bin/npx"
export STUB_FIXTURES="$fixtures"

fail() { echo "FAIL: $*" >&2; exit 1; }

# Runs the script with the fake `npx`; sets OUT (stdout), ERR (stderr), RC and
# CALLS (every recorded call, one per line).
# $1 = STUB_STATUS, $2 = output fixture, the rest = the script's arguments.
# STUB_UPLOAD, when set by the caller, reaches the fake.
run() {
  local status="$1" output="$2"
  shift 2
  : >"$work/calls"
  set +e
  OUT="$(PATH="$work/bin:$PATH" STUB_CALLS="$work/calls" STUB_STATUS="$status" \
    STUB_UPLOAD="${STUB_UPLOAD:-}" STUB_OUTPUT="${fixtures}/${output}" \
    bash "$script" "$@" 2>"$work/err")"
  RC=$?
  set -e
  ERR="$(cat "$work/err")"
  CALLS="$(cat "$work/calls")"
}

# $1 = case name: the last run wrote a GitHub `::error::` annotation to
# stdout, where GitHub reads workflow commands.
annotated() {
  [[ "$OUT" == *"::error::"* ]] || fail "${1}: must print an ::error:: annotation on stdout: ${OUT}"
}

calls_are() { # $1 = case name, $2 = the expected calls, one per line
  [ "$CALLS" = "$2" ] \
    || fail "${1}: unexpected wrangler calls.
expected:
$2
got:
${CALLS}"
}

# --- bad_arguments_exit_2_without_calling_wrangler ---
for args in "" "dev" "staging $sha" "dev ${sha:0:7}" "dev ${sha^^}" "prod $sha extra"; do
  # shellcheck disable=SC2086 # split the case into the script's arguments
  run present output-version-upload.ndjson $args
  [ "$RC" = 2 ] || fail "bad arguments '${args}': must exit 2, got ${RC}"
  [[ "$ERR" == *usage* ]] || fail "bad arguments '${args}': must print usage: ${ERR}"
  [ -z "$CALLS" ] || fail "bad arguments '${args}': must call nothing: ${CALLS}"
done
echo "ok - bad_arguments_exit_2_without_calling_wrangler"

# --- dev_present_uploads_deploys_and_applies_triggers ---
run present output-version-upload.ndjson dev "$sha"
[ "$RC" = 0 ] || fail "dev present: rc ${RC}: ${ERR}"
calls_are "dev present" "--no-install wrangler deployments status --env dev --json
--no-install wrangler versions upload --env dev --tag $sha --message $sha
--no-install wrangler versions deploy ${version_id}@100% --env dev --yes --message $sha
--no-install wrangler triggers deploy --env dev"
echo "ok - dev_present_uploads_deploys_and_applies_triggers"

# --- prod_present_uploads_deploys_never_triggers ---
run present output-version-upload.ndjson prod "$sha"
[ "$RC" = 0 ] || fail "prod present: rc ${RC}: ${ERR}"
calls_are "prod present" "--no-install wrangler deployments status --env \"\" --json
--no-install wrangler versions upload --env \"\" --tag $sha --message $sha
--no-install wrangler versions deploy ${version_id}@100% --env \"\" --yes --message $sha"
echo "ok - prod_present_uploads_deploys_never_triggers"

# --- dev_missing_creates_with_tagged_deploy ---
run missing output-deploy.ndjson dev "$sha"
[ "$RC" = 0 ] || fail "dev missing: rc ${RC}: ${ERR}"
calls_are "dev missing" "--no-install wrangler deployments status --env dev --json
--no-install wrangler deploy --env dev --tag $sha --message $sha
--no-install wrangler triggers deploy --env dev"
echo "ok - dev_missing_creates_with_tagged_deploy"

# --- prod_missing_creates_with_tagged_deploy_never_triggers ---
run missing output-deploy.ndjson prod "$sha"
[ "$RC" = 0 ] || fail "prod missing: rc ${RC}: ${ERR}"
calls_are "prod missing" "--no-install wrangler deployments status --env \"\" --json
--no-install wrangler deploy --env \"\" --tag $sha --message $sha"
echo "ok - prod_missing_creates_with_tagged_deploy_never_triggers"

# --- status_failure_other_than_missing_exits_1_without_deploying ---
for status in auth network; do
  for env_name in dev prod; do
    run "$status" output-version-upload.ndjson "$env_name" "$sha"
    [ "$RC" = 1 ] || fail "${status} ${env_name}: must exit 1, got ${RC}"
    [ "$(wc -l <"$work/calls")" = 1 ] \
      || fail "${status} ${env_name}: must stop after deployments status: ${CALLS}"
    [[ "$CALLS" == "--no-install wrangler deployments status "* ]] \
      || fail "${status} ${env_name}: the one call must be deployments status: ${CALLS}"
    [[ "$ERR$OUT" == *"$(tail -n 1 "${fixtures}/status-${status}.txt")"* ]] \
      || fail "${status} ${env_name}: must show Wrangler's error: ${OUT} ${ERR}"
    annotated "${status} ${env_name}"
  done
done
echo "ok - status_failure_other_than_missing_exits_1_without_deploying"

# --- upload_without_version_id_exits_1_without_deploying ---
run present output-no-id.ndjson dev "$sha"
[ "$RC" = 1 ] || fail "upload without id: must exit 1, got ${RC}"
annotated "upload without id"
calls_are "upload without id" "--no-install wrangler deployments status --env dev --json
--no-install wrangler versions upload --env dev --tag $sha --message $sha"
echo "ok - upload_without_version_id_exits_1_without_deploying"

# --- first_deploy_without_version_id_exits_1 ---
run missing output-no-id.ndjson dev "$sha"
[ "$RC" = 1 ] || fail "deploy without id: must exit 1, got ${RC}"
annotated "deploy without id"
calls_are "deploy without id" "--no-install wrangler deployments status --env dev --json
--no-install wrangler deploy --env dev --tag $sha --message $sha"
echo "ok - first_deploy_without_version_id_exits_1"

# --- upload_failure_exits_without_deploying ---
for env_name in dev prod; do
  STUB_UPLOAD=fail run present output-version-upload.ndjson "$env_name" "$sha"
  [ "$RC" != 0 ] || fail "upload failure ${env_name}: must fail"
  [ "$(wc -l <"$work/calls")" = 2 ] \
    || fail "upload failure ${env_name}: must stop after versions upload: ${CALLS}"
  [[ "$(tail -n 1 "$work/calls")" == "--no-install wrangler versions upload "* ]] \
    || fail "upload failure ${env_name}: the last call must be versions upload: ${CALLS}"
done
echo "ok - upload_failure_exits_without_deploying"

echo "all deploy-version tests passed"
