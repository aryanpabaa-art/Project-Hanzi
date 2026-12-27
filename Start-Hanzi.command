#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then
  set +u
  . "$HOME/.nvm/nvm.sh"
  set -u
fi
node -e 'if (+process.versions.node.split(".")[0]<20) throw Error("Install Node 22 or 24")'
if [ ! -d .venv ]; then python3 -m venv .venv; fi
.venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
if [ ! -f .env ]; then
  umask 077
  .venv/bin/python - <<'PY'
import secrets
from pathlib import Path
template = Path(".env.example").read_text()
for key in ["HANZI_TOKEN", "POSTGRES_PASSWORD"]:
    template = template.replace(key + "=", key + "=" + secrets.token_hex(32))
Path(".env").write_text(template)
PY
fi
npm install --no-fund --no-audit
npm run build
.venv/bin/python -m uvicorn backend.main:app --env-file .env --host 127.0.0.1 --port 8000 &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
echo "Open http://127.0.0.1:3000 in your browser. Your private access token is in .env."
npm run start -- --hostname 127.0.0.1
