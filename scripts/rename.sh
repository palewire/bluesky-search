#!/usr/bin/env bash
# Turn the template into your plugin. Run it once, right after "Use this template".
#
# Usage: scripts/rename.sh <slug> <Display Name> <ENV_PREFIX> <owner>
#   scripts/rename.sh weather-lookup "Weather Lookup" WEATHER palewire
#
# It replaces the placeholder names everywhere, renames the files, and then you
# run `npm install`, `npm run plugin:build` and `npm run check`.
set -euo pipefail

slug="${1:?slug, such as weather-lookup}"
display="${2:?display name, such as \"Weather Lookup\"}"
prefix="${3:?environment prefix, such as WEATHER}"
owner="${4:?GitHub owner, such as palewire}"

case "$slug" in *[!a-z0-9-]*|-*|*-) echo "slug must be lowercase letters, digits and dashes" >&2; exit 1 ;; esac
case "$prefix" in *[!A-Z0-9_]*|"") echo "prefix must be capitals, digits and underscores" >&2; exit 1 ;; esac

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

camel="$(printf '%s' "$display" | sed -E 's/[^A-Za-z0-9]+/ /g' | awk '{for(i=1;i<=NF;i++)printf "%s%s",toupper(substr($i,1,1)),substr($i,2)}')"
snake="$(printf '%s' "$slug" | tr '-' '_')"

files="$(git ls-files -z 2>/dev/null | tr '\0' '\n' | grep -v -E '^(package-lock\.json|assets/icon\.png|scripts/rename\.sh)$' || true)"
[ -n "$files" ] || files="$(find . -type f -not -path './node_modules/*' -not -path './.git/*' -not -name package-lock.json -not -name icon.png -not -name rename.sh)"

# Longest names first, so "example-plugin" is not caught by a shorter pattern.
printf '%s\n' "$files" | xargs -d '\n' sed -i \
  -e "s#palewire/example-plugin#${owner}/${slug}#g" \
  -e "s#example-plugin#${slug}#g" \
  -e "s#example_lookup#${snake}#g" \
  -e "s#EXAMPLE_API_KEY#${prefix}_API_KEY#g" \
  -e "s#ExampleClient#${camel}Client#g" \
  -e "s#ExampleError#${camel}Error#g" \
  -e "s#example-client#${slug}-client#g" \
  -e "s#Example Plugin#${display}#g" \
  -e "s#Example lookup#${display} lookup#g"

mv src/example-client.ts "src/${slug}-client.ts"
mv src/example-client.test.ts "src/${slug}-client.test.ts"
mv skills/example-plugin "skills/${slug}"

echo "Renamed to ${slug}. Next: npm install, npm run plugin:build, npm run check."
