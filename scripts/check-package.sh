#!/usr/bin/env bash
set -euo pipefail

# Install outside the checkout so a missing export or file cannot resolve to local sources.
consumer=$(mktemp -d)
trap 'rm -rf "$consumer"' EXIT
tarball=$(npm pack --silent --ignore-scripts --pack-destination "$consumer")
effect=$(node -p "require('./package.json').devDependencies.effect")
types=${1:-$(node -p "require('./package.json').devDependencies['@types/bun']")}
runtime=$(bun --version)
if [[ "$runtime" != "$types" ]]; then
  echo "Expected Bun $types, found $runtime" >&2
  exit 1
fi
tsc="$PWD/node_modules/.bin/tsc"
cp tsconfig.json "$consumer/"
mkdir "$consumer/test"
cp test/fixtures/package.ts "$consumer/test/package.test.ts"

cd "$consumer"
echo '{"private":true,"type":"module"}' > package.json
npm install --ignore-scripts --no-audit --no-fund "./$tarball" "effect@$effect" "@types/bun@$types"
test -s node_modules/@magoz/effect-bun-test/LICENSE
"$tsc" -p tsconfig.json
bun test ./test/package.test.ts

# Preserve exactly the file the consumer installed for the separate release job.
if [[ -n "${2:-}" ]]; then
  cp "$tarball" "$2"
fi
