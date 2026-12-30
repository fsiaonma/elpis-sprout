#!/bin/zsh
set -eu
cd "${0:A:h}"
export PORT="${PORT:-8044}"
SPROUT_NO_OPEN=1 ./打开小芽.command
if ! command -v node >/dev/null; then
  for runtime in "$HOME"/.nvm/versions/node/v*/bin(NOn); do
    if [[ -x "$runtime/node" ]]; then export PATH="$runtime:$PATH"; break; fi
  done
fi
node --env-file-if-exists=.env scripts/phone.cjs on
sleep 3
if [[ "${SPROUT_NO_OPEN:-}" != 1 ]]; then /usr/bin/open "http://localhost:$PORT/view/sprout#share"; fi
