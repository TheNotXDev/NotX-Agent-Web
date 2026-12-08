#!/usr/bin/env sh
set -eu
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
cd "$SCRIPT_DIR"
if command -v python3 >/dev/null 2>&1; then
  exec python3 server.py "$@"
fi
if command -v python >/dev/null 2>&1; then
  exec python server.py "$@"
fi
printf '%s\n' "Python 3 is required. Install Python 3 and try again." >&2
exit 1
