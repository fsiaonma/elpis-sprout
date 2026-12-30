#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p .runtime/models
model=.runtime/models/Qwen3-0.6B-Q8_0.gguf
sha=9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031
check_model() {
  printf '%s  %s\n' "$sha" "$1" | shasum -a 256 -c -
}
if [ -f "$model" ] && check_model "$model"; then exit 0; fi
curl --fail --location --retry 2 --connect-timeout 15 --max-time 600 --proto '=https' --proto-redir '=https' -sS https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf -o "$model.part"
check_model "$model.part"
mv "$model.part" "$model"
