#!/bin/sh
# Runs the API (loopback only) and the Next.js server (public) in one container.
set -e
cd /app/backend
/opt/venv/bin/python -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 &
API_PID=$!
cd /app/frontend
node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-3000}" &
WEB_PID=$!
trap 'kill $API_PID $WEB_PID 2>/dev/null' INT TERM
# Exit (and let the platform restart us) as soon as either process dies.
while kill -0 $API_PID 2>/dev/null && kill -0 $WEB_PID 2>/dev/null; do sleep 2; done
kill $API_PID $WEB_PID 2>/dev/null || true
exit 1
