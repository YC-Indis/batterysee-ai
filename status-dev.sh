#!/usr/bin/env bash
# BatterySee service status (macOS)
check() {
  local name=$1 port=$2 url=$3
  if lsof -i :"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    if curl -sf -o /dev/null -m 3 "$url"; then
      echo "[OK] $name  $url"
    else
      echo "[??] $name  port $port open but HTTP not ready"
    fi
  else
    echo "[--] $name  not running (:$port)"
  fi
}

echo "=== BatterySee Status ==="
check "API" 8000 "http://127.0.0.1:8000/health"
check "Web" 5173 "http://127.0.0.1:5173/"
