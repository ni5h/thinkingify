#!/usr/bin/env bash
# Starts both halves of Bookaroo: the server (port 8100) and the app (port 4200).
# Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -x server/.venv/bin/python ]; then
  echo "Bookaroo's server isn't set up yet. A grown-up can follow server/README.md."
  exit 1
fi

(cd server && exec .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8100 --reload --reload-dir app) &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT

npx ng serve "$@"
