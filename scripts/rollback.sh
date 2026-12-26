#!/usr/bin/env bash
# Roll a plugin back: restore its files from an earlier release under a new,
# higher version. It never commits, tags, or pushes.
set -euo pipefail

die() { echo "Error: $*" >&2; exit 1; }

if [ $# -ne 2 ]; then
  echo "Usage: scripts/rollback.sh <plugin> <version to restore>" >&2
  exit 2
fi
plugin=$1
target=${2#v}
[[ $plugin =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "invalid plugin name: $plugin"

cd "$(dirname "${BASH_SOURCE[0]}")/.."
dir=plugins/$plugin
manifest=$dir/.claude-plugin/plugin.json
tag=$plugin--v$target

for tool in jq git claude; do
  command -v "$tool" >/dev/null || die "$tool is not installed"
done
[ -f "$manifest" ] || die "$manifest does not exist"
git rev-parse -q --verify "refs/tags/$tag" >/dev/null ||
  die "tag $tag not found. Run \"git fetch --tags\", then \"git tag --list '$plugin--v*'\""
git cat-file -e "refs/tags/$tag:$manifest" 2>/dev/null || die "$tag does not contain $manifest"
[ -z "$(git status --porcelain -- "$dir")" ] || die "$dir has uncommitted changes"

current=$(jq -r '.version // empty' "$manifest")
[[ $current =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] ||
  die "current version \"$current\" is not X.Y.Z"
[ "$current" != "$target" ] || die "$plugin is already at $target"
next=${BASH_REMATCH[1]}.${BASH_REMATCH[2]}.$((BASH_REMATCH[3] + 1))

undo() {
  echo "Rollback failed. Restoring $dir." >&2
  git restore --source=HEAD --staged --worktree -- "$dir"
}
trap undo ERR

# Also removes files that were added after the restored release.
git restore --source="refs/tags/$tag" --staged --worktree -- "$dir"
scripts/release.sh "$plugin" "$next"
git add -- "$dir"

trap - ERR
echo
echo "The files of $plugin $target are staged as version $next."
echo "Only $dir changed. Check whether its marketplace.json entry needs a change too."
