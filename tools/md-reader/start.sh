#!/usr/bin/env sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
SERVER_JS="$SCRIPT_DIR/server/server.mjs"
DIST_HTML="$SCRIPT_DIR/dist/index.html"

if command -v node >/dev/null 2>&1; then
  echo "Starting Local Markdown Reader Server..."
  exec node "$SERVER_JS" "$@"
fi

echo "Node.js not found. Falling back to standalone offline reader..."
if [ -f "$DIST_HTML" ]; then
  if command -v open >/dev/null 2>&1; then
    open "$DIST_HTML"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$DIST_HTML"
  else
    echo "Please open this file in your browser: file://$DIST_HTML"
  fi
  exit 0
else
  echo "Error: Neither Node.js nor dist/index.html was found." >&2
  exit 1
fi
