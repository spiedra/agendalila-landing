#!/usr/bin/env bash
# Tests scripts/check-forward-only.sh, which refuses a promotion that would
# move prod (the Git tag `landing-prod`) backward, against a throwaway Git
# repository in a temporary directory. Its history:
#
#   first -- second -- third   (main)
#        \
#         side                 (another line of history)
#
# The Git configuration of the machine is ignored, so a global setting (commit
# signing, hooks) cannot change the result. Needs bash and git; no network.
#
#   bash scripts/tests/check-forward-only.test.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
script="${here}/../check-forward-only.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid

fail() { echo "FAIL: $*" >&2; exit 1; }

repo="${work}/repo"
git init --quiet --initial-branch=main "$repo"
commit() { # $1 = message; prints the new commit's SHA
  git -C "$repo" commit --quiet --allow-empty -m "$1"
  git -C "$repo" rev-parse HEAD
}
first="$(commit first)"
second="$(commit second)"
third="$(commit third)"
git -C "$repo" checkout --quiet -b side "$first"
side="$(commit side)"
git -C "$repo" checkout --quiet main

tag_at() { git -C "$repo" tag --force landing-prod "$1" >/dev/null; }

# Runs the script inside $1 (a repository); sets OUT, ERR and RC.
run_in() {
  local dir="$1"
  shift
  set +e
  OUT="$(cd "$dir" && bash "$script" "$@" 2>"$work/err")"
  RC=$?
  set -e
  ERR="$(cat "$work/err")"
}

passes() { # $1 = case name
  [ "$RC" = 0 ] || fail "${1}: must pass, got ${RC}: ${ERR}"
}
refused() { # $1 = case name, $2 = text the reason must contain
  [ "$RC" = 2 ] || fail "${1}: must exit 2, got ${RC}: ${OUT} ${ERR}"
  [[ "$ERR" == *"$2"* ]] || fail "${1}: unexpected reason: ${ERR}"
}

# --- passes_without_a_tag (the first promotion) ---
run_in "$repo" "$second"
passes passes_without_a_tag
echo "ok - passes_without_a_tag"

# --- passes_the_tagged_commit_itself (a re-run of the same promotion) ---
tag_at "$second"
run_in "$repo" "$second"
passes passes_the_tagged_commit_itself
echo "ok - passes_the_tagged_commit_itself"

# --- passes_a_descendant_of_the_tag ---
run_in "$repo" "$third"
passes passes_a_descendant_of_the_tag
echo "ok - passes_a_descendant_of_the_tag"

# --- refuses_an_ancestor_of_the_tag (prod or the tag would move backward) ---
run_in "$repo" "$first"
refused refuses_an_ancestor_of_the_tag "only moves forward"
[ -z "$OUT" ] || fail "refuses_an_ancestor_of_the_tag: must print nothing on stdout: ${OUT}"
echo "ok - refuses_an_ancestor_of_the_tag"

# --- refuses_another_line_of_history ---
run_in "$repo" "$side"
refused refuses_another_line_of_history "only moves forward"
echo "ok - refuses_another_line_of_history"

# --- refuses_a_commit_missing_from_the_clone ---
run_in "$repo" 0123456789abcdef0123456789abcdef01234567
refused refuses_a_commit_missing_from_the_clone "not in this clone"
echo "ok - refuses_a_commit_missing_from_the_clone"

# --- refuses_a_shallow_clone (ancestry cannot be proven) ---
git clone --quiet --depth 1 "file://${repo}" "${work}/shallow"
git -C "${work}/shallow" fetch --quiet --depth 1 origin tag landing-prod
run_in "${work}/shallow" "$third"
refused refuses_a_shallow_clone "shallow"
echo "ok - refuses_a_shallow_clone"

# --- refuses_outside_a_repository ---
mkdir "${work}/plain"
run_in "${work}/plain" "$third"
refused refuses_outside_a_repository "not a Git repository"
echo "ok - refuses_outside_a_repository"

# --- refuses_bad_arguments ---
for args in "" "${third:0:7}" "${third^^}" "$second $third"; do
  # shellcheck disable=SC2086 # split the case into the script's arguments
  run_in "$repo" $args
  refused "bad arguments '${args}'" usage
done
echo "ok - refuses_bad_arguments"

echo "all check-forward-only tests passed"
