#!/bin/bash
# Undaunted 40K: starts the game, opens it in the browser and shows the links.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)'; then
  echo
  echo "  Serve Node.js versione 20 o più nuova."
  echo "  Scaricalo da https://nodejs.org (versione LTS), installalo e riprova."
  echo
  printf "Premi Invio per chiudere… "; read -r _
  exit 1
fi
[ -f node_modules/ws/package.json ] || npm install --omit=dev --no-audit --no-fund
node server/server.mjs --pubblico --apri
printf "Premi Invio per chiudere… "; read -r _
