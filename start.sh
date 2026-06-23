how to run this project now
#!/usr/bin/env bash
# Convenience: start webapp and detection-service together.
# Usage:
#   ./start.sh           # boot both processes (stays attached to tail logs)
#   ./start.sh stop      # kill any running instances
#
# On Windows, use start.ps1 instead:
#   powershell -ExecutionPolicy Bypass -File .\start.ps1

set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OS_TYPE="$(uname -s 2>/dev/null || echo unknown)"
IS_WINDOWS=false
if [[ "$OS_TYPE" == MINGW* || "$OS_TYPE" == MSYS* || "$OS_TYPE" == CYGWIN* || "$OS_TYPE" == Windows_NT ]]; then
  IS_WINDOWS=true
fi

if [[ "$IS_WINDOWS" == true ]]; then
  PY="${PYTHON:-$ROOT/env/Scripts/python.exe}"
else
  PY="${PYTHON:-$ROOT/env/bin/python3}"
fi

WEBAPP_PID_FILE="$ROOT/.webapp.pid"
PYTHON_PID_FILE="$ROOT/.python.pid"

stop_all() {
  echo "Stopping existing services..."

  if [[ -f "$WEBAPP_PID_FILE" ]]; then
    WEBAPP_PID="$(cat "$WEBAPP_PID_FILE")"
    if kill -0 "$WEBAPP_PID" 2>/dev/null; then
      echo "Stopping webapp PID=$WEBAPP_PID"
      kill "$WEBAPP_PID" 2>/dev/null || true
    fi
    rm -f "$WEBAPP_PID_FILE"
  fi

  if [[ -f "$PYTHON_PID_FILE" ]]; then
    PYTHON_PID="$(cat "$PYTHON_PID_FILE")"
    if kill -0 "$PYTHON_PID" 2>/dev/null; then
      echo "Stopping python PID=$PYTHON_PID"
      kill "$PYTHON_PID" 2>/dev/null || true
    fi
    rm -f "$PYTHON_PID_FILE"
  fi

  if [[ "$IS_WINDOWS" == true ]]; then
    if command -v taskkill >/dev/null 2>&1; then
      taskkill /F /IM node.exe /T >/dev/null 2>&1 || true
    fi
  else
    if command -v pkill >/dev/null 2>&1; then
      pkill -f "next dev" 2>/dev/null || true
      pkill -f "detection-service/main.py" 2>/dev/null || true
    fi
  fi

  echo "Stopped."
}

if [[ "${1:-}" == "stop" ]]; then
  stop_all
  exit 0
fi

# --- Webapp (Next.js dev) ---------------------------------------------------
echo "Starting Next.js webapp …"
(
  cd "$ROOT/webapp"
  nohup npm run dev < /dev/null > "$ROOT/webapp/.next.log" 2>&1 &
  echo $! > "$WEBAPP_PID_FILE"
)
WEBAPP_PID="$(cat "$WEBAPP_PID_FILE" 2>/dev/null || echo "?")"
echo "  PID=$WEBAPP_PID, logs: webapp/.next.log"

echo "Waiting for Next.js health check …"
for i in $(seq 1 30); do
  if command -v curl >/dev/null 2>&1 && curl -sf http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "  Webapp ready"
    break
  fi

  if command -v wget >/dev/null 2>&1 && wget -qO- http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "  Webapp ready"
    break
  fi

  sleep 1
done

if [[ ! -x "$PY" ]]; then
  echo "ERROR: Python not found at $PY"
  echo "       Set PYTHON env var or create venv at ./env/"
  exit 1
fi

echo "Starting Python detection service …"
(
  cd "$ROOT/detection-service"
  nohup "$PY" main.py < /dev/null > "$ROOT/detection-service/.python.log" 2>&1 &
  echo $! > "$PYTHON_PID_FILE"
)
PYTHON_PID="$(cat "$PYTHON_PID_FILE" 2>/dev/null || echo "?")"
echo "  PID=$PYTHON_PID, logs: detection-service/.python.log"

echo ""
echo "──────────────────────────────────────────────────────────────"
echo "  Sentinel surveillance running:"
echo "    Webapp           http://localhost:3000"
echo "    Detection stream http://localhost:5000/video_feed"
echo "──────────────────────────────────────────────────────────────"
echo "  Stop with:  ./start.sh stop"
echo ""
echo "Tailing detection-service log (Ctrl+C to stop tailing — services keep running):"

tail -F "$ROOT/detection-service/.python.log"
