#!/usr/bin/env bash
# BatterySee one-click dev — macOS (API + Web)
# Usage:
#   ./start-dev.sh              start API + Web
#   ./start-dev.sh --restart    force restart
#   ./start-dev.sh --open       start and open browser

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

kill_port() {
  lsof -ti :"$1" 2>/dev/null | xargs kill -9 2>/dev/null || true
}

OPEN_BROWSER=0
if [[ "$1" == "--open" ]]; then OPEN_BROWSER=1; fi
if [[ "$1" == "--restart" ]] || [[ "$2" == "--restart" ]]; then
  echo "[..] Restart: stopping 8000 / 5173..."
  kill_port 8000
  kill_port 5173
  sleep 1
fi

SERVER="$ROOT/server"
LOG="$SERVER/logs"
mkdir -p "$LOG"

if [[ ! -f "$SERVER/.env" ]]; then
  cp "$SERVER/.env.example" "$SERVER/.env"
  echo "[!] Created server/.env — fill DEEPSEEK_API_KEY before LLM features work"
fi

if [[ ! -d "$SERVER/.venv" ]]; then
  echo "[..] Creating Python venv..."
  python3 -m venv "$SERVER/.venv"
fi
# shellcheck disable=SC1091
source "$SERVER/.venv/bin/activate"
pip install -q -r "$SERVER/requirements.txt"

if ! lsof -i :8000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "[..] Starting API..."
  cd "$SERVER"
  nohup python main.py >> "$LOG/api.out.log" 2>> "$LOG/api.err.log" &
  echo $! > "$LOG/api.pid"
  cd "$ROOT"
else
  echo "[OK] API already on :8000"
fi

if ! lsof -i :5173 -sTCP:LISTEN >/dev/null 2>&1; then
  if [[ ! -d "$ROOT/node_modules" ]]; then
    echo "[..] npm install (first time)..."
    npm install
  fi
  echo "[..] Starting frontend..."
  nohup npm run dev >> "$LOG/web.out.log" 2>> "$LOG/web.err.log" &
  echo $! > "$LOG/web.pid"
else
  echo "[OK] Web already on :5173"
fi

echo ""
echo "Cockpit:  http://127.0.0.1:5173"
echo "API docs: http://127.0.0.1:8000/docs"
echo "Stop:     ./stop-dev.sh"

if [[ "$OPEN_BROWSER" == "1" ]]; then
  open "http://127.0.0.1:5173"
fi
