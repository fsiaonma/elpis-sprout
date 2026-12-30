// Only a synthetic check reaches Bailian. The credential is never accepted over HTTP.
const fs = require('node:fs')
const { randomUUID } = require('node:crypto')
process.umask(0o077)
const destination = '.runtime/private/bailian.key'
async function main() {
  const save = process.argv.includes('--save')
  const key = (
    save
      ? fs.readFileSync(0, 'utf8')
      : fs.existsSync(destination)
        ? fs.readFileSync(destination, 'utf8')
        : process.env.SPROUT_DASHSCOPE_API_KEY || process.env.DASHSCOPE_API_KEY || ''
  ).trim()
  if (!/^sk-[A-Za-z0-9._-]{10,512}$/.test(key)) throw Error('format')
  const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(24000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'qwen-plus',
      enable_thinking: false,
      response_format: { type: 'json_object' },
      temperature: 0,
      max_tokens: 64,
      messages: [
        { role: 'user', content: '按 JSON 返回一个对象，合成测试宝宝月龄为十二，字段 month 为整数。' },
      ],
    }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const id = body.request_id || response.headers.get('x-request-id')
    if (typeof id === 'string' && /^[a-f0-9-]{32,40}$/i.test(id)) console.error('百炼请求编号', id)
    const code = body.error?.code
    if (code === 'invalid_api_key') console.error('invalid_api_key · 请核对北京地域 API Key 是否有效')
    console.error(
      '百炼 qwen-plus 返回 HTTP ' +
        response.status +
        (response.status === 401 ? '，密钥未通过北京地域鉴权。' : '。'),
    )
    process.exitCode = 1
    return
  }
  const body = await response.json()
  if (body.model !== 'qwen-plus' || JSON.parse(body.choices[0].message.content).month !== 12)
    throw Error('output')
  if (save) {
    fs.mkdirSync('.runtime/private', { recursive: true })
    const temp = destination + '.' + randomUUID()
    fs.writeFileSync(temp, key, { flag: 'wx', mode: 0o600 })
    fs.renameSync(temp, destination)
  }
  console.log(
    '百炼 qwen-plus 合成用例通过。' + (save ? '已更新本项目服务端密钥。刷新页面后默认使用云端千问。' : ''),
  )
}
main().catch(() => {
  console.error('校验未通过，请检查百炼密钥格式和网络。没有更换密钥。')
  process.exitCode = 1
})
