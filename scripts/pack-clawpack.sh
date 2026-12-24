#!/usr/bin/env bash
# Build the archive that is published to ClawHub.
#
# `openclaw plugins pack` bundles the compiled code, manifest and skill into one
# self-contained archive, but it leaves out the icon, README and license. This
# adds them, so the ClawHub listing has its thumbnail.
#
# Usage: scripts/pack-clawpack.sh <output.tgz>
set -euo pipefail

out="${1:?Usage: scripts/pack-clawpack.sh <output.tgz>}"
root="$(cd "$(dirname "$0")/.." && pwd)"
case "$out" in /*) ;; *) out="$PWD/$out" ;; esac

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

cd "$root"
npm run build >/dev/null
npx openclaw plugins pack --out "$work/base.tgz" >/dev/null

mkdir "$work/unpacked"
tar -xzf "$work/base.tgz" -C "$work/unpacked"
mkdir "$work/unpacked/package/assets"
cp assets/icon.png "$work/unpacked/package/assets/icon.png"
cp README.md LICENSE "$work/unpacked/package/"

mkdir -p "$(dirname "$out")"
rm -f "$out"
tar --sort=name --owner=0 --group=0 --numeric-owner -czf "$out" -C "$work/unpacked" package
tar -tzf "$out"
