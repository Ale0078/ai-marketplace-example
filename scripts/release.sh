#!/usr/bin/env bash
# Prepare a plugin release: validate the plugin and change its version.
# Edits plugin.json only. It never commits, tags, or pushes.
set -euo pipefail

usage() {
  echo "Usage: scripts/release.sh <plugin> <patch|minor|major|X.Y.Z>" >&2
  exit 2
}
die() { echo "Error: $*" >&2; exit 1; }

[ $# -eq 2 ] || usage
plugin=$1
bump=$2
[[ $plugin =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "invalid plugin name: $plugin"

cd "$(dirname "${BASH_SOURCE[0]}")/.."
dir=plugins/$plugin
manifest=$dir/.claude-plugin/plugin.json
semver='^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'

for tool in jq git claude; do
  command -v "$tool" >/dev/null || die "$tool is not installed"
done
[ -f "$manifest" ] || die "$manifest does not exist"
[ "$(jq -r '.name' "$manifest")" = "$plugin" ] || die "\"name\" in $manifest must be \"$plugin\""
jq -e --arg name "$plugin" 'any(.plugins[]; .name == $name)' .claude-plugin/marketplace.json >/dev/null ||
  die "$plugin is not listed in .claude-plugin/marketplace.json"

current=$(jq -r '.version // empty' "$manifest")
[[ $current =~ $semver ]] || die "current version \"$current\" is not X.Y.Z"
major=${BASH_REMATCH[1]} minor=${BASH_REMATCH[2]} patch=${BASH_REMATCH[3]}

case $bump in
  patch) next=$major.$minor.$((patch + 1)) ;;
  minor) next=$major.$((minor + 1)).0 ;;
  major) next=$((major + 1)).0.0 ;;
  *)
    [[ $bump =~ $semver ]] || usage
    next=$bump
    jq -en --arg a "$next" --arg b "$current" \
      'def v: split(".") | map(tonumber); ($a | v) > ($b | v)' >/dev/null ||
      die "$next is not higher than the current version $current"
    ;;
esac

tag=$plugin--v$next
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
  die "tag $tag already exists"
fi

claude plugin validate "./$dir" --strict

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
jq --arg version "$next" '.version = $version' "$manifest" > "$tmp"
cat "$tmp" > "$manifest"

cat <<MSG

$plugin: $current -> $next

Next:
  1. Review the changes, commit them, and open a pull request.
  2. After the merge, on an up-to-date main, run:
     claude plugin tag $dir --push
MSG
