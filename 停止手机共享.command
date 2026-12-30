#!/bin/zsh
set -eu
cd "${0:A:h}"
if ! command -v node >/dev/null; then
  for runtime in "$HOME"/.nvm/versions/node/v*/bin(NOn); do
    if [[ -x "$runtime/node" ]]; then export PATH="$runtime:$PATH"; break; fi
  done
fi
node scripts/phone.cjs off
