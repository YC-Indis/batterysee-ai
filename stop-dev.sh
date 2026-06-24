#!/usr/bin/env bash
# Stop BatterySee local dev (macOS)
ROOT="$(cd "$(dirname "$0")" && pwd)"
LOG="$ROOT/server/logs"

kill_port() {
  lsof -ti :"$1" 2>/dev/null | xargs kill -9 2>/dev/null || true
}

echo "=== BatterySee Stop ==="
kill_port 8000
kill_port 5173

for f in api.pid web.pid; do
  rm -f "$LOG/$f"
done

echo "Done. Run ./start-dev.sh to start again."
