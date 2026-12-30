#!/bin/zsh
set -eu
cd "${0:A:h}"
if ! command -v node >/dev/null; then
 for runtime in "$HOME"/.nvm/versions/node/v*/bin(NOn); do
   if [[ -x "$runtime/node" ]]; then
    export PATH="$runtime:$PATH"
    break
   fi
 done
fi
echo '请输入阿里云百炼北京地域 API Key。输入隐藏，回车后用合成样例验证 qwen-plus，并运行云端双轮和浏览器测试，可能产生少量费用。仅验证成功才保存至小芽项目的本机私有目录。'
read -rs secretKey
echo
[[ -n "$secretKey" ]] || exit 1
print -rn -- "$secretKey" | node scripts/bailian.cjs --save
unset secretKey

echo '正在验证云端千问提取、计划生成和手机交互，全程使用合成家庭。'
npm run test:live
npm run test:live:browser
echo '云端千问已通过真实链路验收。请刷新小芽。'
