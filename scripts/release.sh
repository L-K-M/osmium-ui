#!/usr/bin/env bash
# Version, verify, commit, and tag a library release.
# Usage: scripts/release.sh X.Y.Z [--push]
set -euo pipefail

readonly SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
readonly REPOSITORY_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
readonly VERSION_PATTERN='^[0-9]+\.[0-9]+\.[0-9]+$'

usage() {
  echo "Usage: scripts/release.sh X.Y.Z [--push]" >&2
}

if [[ $# -lt 1 || $# -gt 2 ]]; then
  usage
  exit 2
fi

readonly version="$1"
readonly push_option="${2:-}"

if [[ ! "$version" =~ $VERSION_PATTERN ]]; then
  echo "Version must use X.Y.Z." >&2
  exit 2
fi

if [[ -n "$push_option" && "$push_option" != "--push" ]]; then
  usage
  exit 2
fi

cd "$REPOSITORY_ROOT"

if [[ "$(git branch --show-current)" != "main" ]]; then
  echo "Releases must start on main." >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree must be clean." >&2
  exit 1
fi

# Releasing from anything but origin/main itself tags a tree nobody has
# reviewed on the remote: behind means stale, ahead means unpushed.
git fetch origin main
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
  echo "Local main must match origin/main; sync first." >&2
  exit 1
fi

readonly tag="v$version"
if git rev-parse --verify --quiet "refs/tags/$tag" >/dev/null; then
  echo "Tag $tag already exists." >&2
  exit 1
fi

# A run that fails after rewriting files but before the release commit used
# to leave them modified, so the next attempt stopped at the clean-tree
# check. Restore exactly the files this script writes when it aborts early;
# the tree was clean when the run started, so nothing of the caller's is
# lost.
declare -ar release_files=(
  README.md demo/macos/Info.plist package.json package-lock.json
)
release_committed=""
restore_release_files() {
  local status=$?
  trap - EXIT
  if [[ -z "$release_committed" && $status -ne 0 ]]; then
    git restore --source=HEAD --staged --worktree -- "${release_files[@]}" 2>/dev/null || true
    rm -f "$REPOSITORY_ROOT/demo/macos/Info.plist.new"
    echo "Release aborted; restored ${release_files[*]}." >&2
  fi
  exit "$status"
}
trap restore_release_files EXIT

# Keep the README release marker in step with the tag. Update it before
# package.json, so a missing marker aborts before any mutation (the sed is
# a no-op then and nothing has been touched). Guard the version first so an
# npm-rejected tag also aborts before the sed rewrites README.md.
if ! printf '%s\n' "$version" | grep -Eq '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-((0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)(\.(0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*))*))?([+]([0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*))?$'; then
  echo "error: '$version' is not a plain semver version; aborting before any file is touched" >&2
  exit 1
fi
sed -i '' -E 's|(<!-- version -->)[^<]*(<!-- /version -->)|\1'"$version"'\2|' \
  "$REPOSITORY_ROOT/README.md"
grep -Fq "<!-- version -->$version<!-- /version -->" "$REPOSITORY_ROOT/README.md" || {
  echo "error: README.md release marker was not updated to $version; expected '<!-- version -->$version<!-- /version -->'" >&2
  exit 1
}

# The native demo app shows its own version, in the Finder's Get Info.
# It has no source but this file, so it moves with the package's.
readonly plist="$REPOSITORY_ROOT/demo/macos/Info.plist"
awk -v v="$version" '
  { print }
  /<key>CFBundleShortVersionString<\/key>/ { getline; print "\t<string>" v "</string>" }
' "$plist" > "$plist.new" && mv "$plist.new" "$plist"
plist_version="$(sed -n '/<key>CFBundleShortVersionString<\/key>/{n;s/.*<string>\([^<]*\)<\/string>.*/\1/p;}' "$plist")"
if [[ "$plist_version" != "$version" ]]; then
  echo "error: the demo app's Info.plist was not updated to $version; found '$plist_version'" >&2
  exit 1
fi

# package.json is the version consumers resolve; the tag must agree with it.
npm version "$version" --no-git-tag-version --allow-same-version

"$SCRIPT_DIR/build.sh" --clean

git add package.json package-lock.json "$REPOSITORY_ROOT/README.md" "$plist"
git commit -s -m "Release osmium-ui $version" \
  -m "Bump the package version and publish the release tag."
release_committed=1
git tag -a "$tag" -m "osmium-ui $version"

if [[ "$push_option" == "--push" ]]; then
  git push origin main "$tag"
fi

echo "Created $tag."
