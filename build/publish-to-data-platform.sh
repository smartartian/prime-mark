#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION="$(python3 -c 'import json; print(json.load(open("src-tauri/tauri.conf.json"))["version"])')"
CLIENT_ID="${PRIMEMARK_CLIENT_ID:-idp_2p3vcop30b7gipby}"
BASE_URL="${DATA_PLATFORM_URL:-http://nas.codegrid.cn:8060}"
BASE_URL="${BASE_URL%/}"
TOKEN="${DATA_PLATFORM_PUBLISH_TOKEN:-}"
CHANNEL="${DATA_PLATFORM_CHANNEL:-stable}"
TARBALL="build/bin/Prime Mark.app.tar.gz"
SIG="$TARBALL.sig"
LATEST="build/bin/latest.json"

if [ -z "$TOKEN" ]; then
  echo "DATA_PLATFORM_PUBLISH_TOKEN is not set; skipping data platform publish." >&2
  exit 0
fi

for file in "$TARBALL" "$SIG" "$LATEST"; do
  if [ ! -f "$file" ]; then
    echo "missing release artifact: $file" >&2
    exit 1
  fi
done

NOTES_FILE="$(mktemp)"
trap 'rm -f "$NOTES_FILE"' EXIT
python3 - "$LATEST" > "$NOTES_FILE" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as fh:
    print(json.load(fh).get("notes", ""))
PY

echo "Publishing Prime Mark $VERSION to $BASE_URL ..."
RESPONSE="$(curl --fail-with-body -sS -X POST "$BASE_URL/open/softwareUpdate/publish" \
  -H "X-Update-Publish-Token: $TOKEN" \
  --form-string "clientId=$CLIENT_ID" \
  --form-string "version=$VERSION" \
  --form-string "channel=$CHANNEL" \
  -F "releaseNotes=<$NOTES_FILE" \
  --form-string "platform=macos" \
  --form-string "arch=arm64" \
  --form-string "packageType=app.tar.gz" \
  -F "signature=<$SIG" \
  -F "file=@$TARBALL;type=application/gzip" \
  --form-string "publish=true")"
printf '%s\n' "$RESPONSE"
python3 - "$RESPONSE" <<'PY'
import json
import sys

body = json.loads(sys.argv[1])
if body.get("code") != 1000:
    raise SystemExit("data platform publish failed: " + str(body.get("message", body)))
print("data platform publish completed")
PY
