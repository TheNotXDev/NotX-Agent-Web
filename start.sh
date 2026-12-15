#!/usr/bin/env sh
set -eu
# Resolve the launcher without changing the caller's --files or --terminal directory.
base=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
exec node "$base/server.mjs" "$@"
