#!/usr/bin/env bash
# Weekly data refresh. Run from the repository root.
# Exit 0: new data, and typecheck, build and tests pass (ready to commit).
# Exit 3: nothing new since the last commit.
# Any other exit: something failed; commit nothing.
#
# Transfermarkt blocks GitHub's runners, so this runs in a scheduled Claude
# cloud session instead. That environment's proxy needs its CA bundle.
set -euo pipefail

if [ -f "$HOME/.ccr/ca-bundle.crt" ]; then
  export SSL_CERT_FILE="$HOME/.ccr/ca-bundle.crt"
  export NODE_EXTRA_CA_CERTS="$HOME/.ccr/ca-bundle.crt"
  export NODE_USE_ENV_PROXY=1
fi
export GOAT_STRICT=1
export NEXT_TELEMETRY_DISABLED=1

python3 -c "import bs4" 2>/dev/null || pip install --quiet beautifulsoup4
[ -d node_modules ] || npm ci --no-audit --no-fund

npm run data

if ! python3 scripts/data_changed.py; then
  echo "No new data since the last commit."
  git checkout -- data public/og 2>/dev/null || true
  exit 3
fi

npx tsc --noEmit
npm run build
npm test
echo "New data is ready to commit."
