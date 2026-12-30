#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if command -v node >/dev/null 2>&1; then
  echo "Starting DLSU Term GPA Calculator (Node.js)..."
  exec node server.mjs --open
elif command -v python3 >/dev/null 2>&1; then
  PORT="${PORT:-4173}"
  URL="http://127.0.0.1:${PORT}/"
  echo "Starting DLSU Term GPA Calculator (Python 3) at ${URL}..."
  (sleep 1 && (open "${URL}" 2>/dev/null || xdg-open "${URL}" 2>/dev/null || true)) &
  exec python3 -m http.server "${PORT}" --bind 127.0.0.1
else
  echo "Opening index.html directly (install Node.js or Python 3 for offline browser OCR)..."
  open "index.html" 2>/dev/null || xdg-open "index.html" 2>/dev/null || echo "Open $(pwd)/index.html in your browser."
fi
