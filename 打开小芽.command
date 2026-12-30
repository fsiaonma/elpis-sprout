#!/bin/zsh
set -eu
cd "${0:A:h}"
export PORT="${PORT:-8044}"
if [[ ! "$PORT" =~ '^[1-9][0-9]{0,4}$' ]] || (( PORT > 65535 )); then
  echo "无效端口"
  exit 1
fi
url="http://localhost:$PORT/"
sprout_ready() {
  [[ -f ".runtime/$PORT.pid" ]] && /usr/sbin/lsof -nP -a -p "$(<".runtime/$PORT.pid")" -iTCP:"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1 &&
    /usr/bin/curl -fsS --noproxy '*' --max-time 2 "${url}view/sprout" 2>/dev/null | /usr/bin/grep -q 'entry.sprout-'
}
if ! sprout_ready; then
  if /usr/sbin/lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t >/dev/null; then
    echo "端口 $PORT 已被占用。未改动已有进程。"
    exit 1
  fi
  if ! command -v node >/dev/null; then
    for runtime in "$HOME"/.nvm/versions/node/v*/bin(NOn); do
      if [[ -x "$runtime/node" ]]; then
        export PATH="$runtime:$PATH"
        break
      fi
    done
  fi
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<22||(a===22&&b<12))process.exit(1)' || { echo "小芽需要 Node.js 22.12 或更高版本"; exit 1; }
  [[ -d node_modules ]] || npm ci --cache .npm-cache
  [[ -f app/public/dist/entry.sprout.tpl && -f dist/modules/home/home.module.js ]] || npm run build
  mkdir -p .runtime
  nohup node --experimental-sqlite --env-file-if-exists=.env server.js >> .runtime/server.log 2>&1 </dev/null &!
  for i in {1..50}; do
    if sprout_ready; then break; fi
    sleep 0.25
  done
fi
sprout_ready || { echo "启动未完成，请检查 .runtime/server.log"; exit 1; }
echo "小芽已就绪 $url"
if [[ "${SPROUT_NO_OPEN:-}" != 1 ]]; then /usr/bin/open "$url"; fi
