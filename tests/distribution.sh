#!/usr/bin/env sh
set -eu
base=$(pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
archive=$(npm pack --silent --offline --ignore-scripts --pack-destination "$tmp")
mkdir "$tmp/isolated"
tar xzf "$tmp/$archive" -C "$tmp/isolated" --strip-components=1
node tests/platform.mjs "$tmp/isolated"
(
  cd "$tmp/isolated"
  test ! -e .env
  test ! -e workspace.json
  test ! -e tests
  test -f .env.example
  node server.mjs --check
  node bin/notx-web.mjs start --check
  if [ "${NOTX_TEST_BROWSER:-0}" = 1 ]; then
    python "$base/tests/browser_node.py"
  fi
)
npm install --prefix "$tmp/client" --offline --ignore-scripts --no-audit --no-fund "$tmp/$archive"
"$tmp/client/node_modules/.bin/notx-web" start --check
