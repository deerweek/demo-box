#!/bin/sh
set -eu

CWD=$(pwd)
REQUESTED_PORT="${BOX_PORT:-}"
CANDIDATES="8080 8090 8100 8180"

pick_port() {
  if [ -n "$REQUESTED_PORT" ]; then
    echo "$REQUESTED_PORT"
    return
  fi

  OCCUPIED=$(lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | awk '
    /LISTEN$/ {
      split($9, parts, ":");
      print parts[length(parts)];
    }
  ')

  for PORT in $CANDIDATES; do
    echo "$OCCUPIED" | grep -qx "$PORT" && continue
    echo "$PORT"
    return
  done

  echo ""
}

PORT=$(pick_port)

if [ -z "$PORT" ]; then
  echo "No free local port found for Box." >&2
  exit 1
fi

echo "Box will start on http://127.0.0.1:$PORT"

npm run build

mkdir -p .cache/go-build
BOX_PORT="$PORT" \
BOX_PUBLIC_BASE_URL="http://127.0.0.1:$PORT" \
GOCACHE="$CWD/.cache/go-build" \
npm run dev:api
