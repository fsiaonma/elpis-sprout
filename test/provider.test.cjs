const { test } = require('node:test'),
  a = require('node:assert/strict')
process.env.SPROUT_TEST = '1'
delete process.env.SPROUT_DASHSCOPE_API_KEY
const { interpret } = require('../dist/core/provider')
test('模型适配器只发送当前句，拒绝畸形、超时、配置缺失，风险在本地处理', async (t) => {
  const marker = '今天爷爷陪，十五分钟'
  process.env.SPROUT_API_KEY = ''
  process.env.SPROUT_MODEL = 'test'
  process.env.SPROUT_ENDPOINT = 'https://example.invalid/chat/completions'
  await a.rejects(interpret(marker, true))
  process.env.SPROUT_API_KEY = 'simulated'
  const mock = t.mock.method(global, 'fetch', async (url, opt) => {
    a.equal(JSON.parse(opt.body).messages[1].content, marker)
    return Response.json({ choices: [{ message: { content: '{"carer":"爷爷","minutes":15}' } }] })
  })
  a.equal((await interpret('宝宝能力退步', true)).risk, true)
  a.equal(mock.mock.callCount(), 0)
  a.deepEqual(await interpret(marker, true), { carer: '爷爷', minutes: 15 })
  mock.mock.mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: '{"minutes":500}' } }] }),
  )
  await a.rejects(interpret(marker, true))
  mock.mock.mockImplementation(async () => {
    throw new DOMException('timeout', 'TimeoutError')
  })
  await a.rejects(interpret(marker, true))
  a.equal((await interpret(marker, false)).minutes, 15)
})
test('显式关闭外发、本项目配置优先，DeepSeek 密钥不能流向自定义地址', () => {
  const { endpoint } = require('../dist/core/provider')
  delete process.env.SPROUT_API_KEY
  delete process.env.SPROUT_MODEL
  delete process.env.SPROUT_ENDPOINT
  process.env.DEEPSEEK_API_KEY = 'fixture'
  process.env.DASHSCOPE_API_KEY = 'fixture-dashscope'
  a.equal(endpoint().hostname, 'dashscope.aliyuncs.com')
  delete process.env.DASHSCOPE_API_KEY
  a.equal(endpoint(), undefined)
  process.env.SPROUT_PROVIDER = 'deepseek'
  a.equal(endpoint().hostname, 'api.deepseek.com')
  process.env.SPROUT_ENDPOINT = 'https://example.invalid/'
  a.equal(endpoint(), undefined)
  process.env.SPROUT_MODEL = 'demo'
  process.env.SPROUT_API_KEY = 'fixture-2'
  a.equal(endpoint().hostname, 'example.invalid')
  process.env.SPROUT_AI_DISABLED = '1'
  a.equal(endpoint(), undefined)
})
test('百炼在服务端单独授权、区分鉴权失败和额度，绝不自动改发别家', async (t) => {
  const provider = require('../dist/core/provider')
  process.env.SPROUT_TEST = '1'
  for (const k of ['SPROUT_API_KEY', 'SPROUT_MODEL', 'SPROUT_ENDPOINT', 'SPROUT_AI_DISABLED'])
    delete process.env[k]
  process.env.DASHSCOPE_API_KEY = 'synthetic'
  process.env.DEEPSEEK_API_KEY = 'other'
  let status = 401,
    model = 'qwen-plus'
  const mock = t.mock.method(global, 'fetch', async (url, opt) => {
    a.equal(url.hostname, 'dashscope.aliyuncs.com')
    a.equal(opt.headers.Authorization, 'Bearer synthetic')
    a.equal(opt.redirect, 'error')
    const body = JSON.parse(opt.body)
    a.equal(body.model, 'qwen-plus')
    a.equal(body.enable_thinking, false)
    return Response.json(
      { model, choices: [{ message: { content: '{"night":true,"wakes":"2-3"}' } }] },
      { status },
    )
  })
  await a.rejects(interpret('昨晚醒两三次', true))
  a.ok(provider.authBlocked() && !provider.billingBlocked)
  status = 402
  await a.rejects(interpret('昨晚醒两三次', true))
  a.ok(!provider.authBlocked() && provider.billingBlocked)
  status = 200
  a.equal((await interpret('昨晚醒两三次', true)).wakes, '2–3')
  a.ok(!provider.authBlocked() && !provider.billingBlocked)
  model = 'other'
  await a.rejects(interpret('昨晚醒两三次', true), /型号不符/)
  a.equal(mock.mock.callCount(), 4)
})
