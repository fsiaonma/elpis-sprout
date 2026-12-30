const { request } = require('./check.cjs')
const a = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require('playwright-core')
module.exports = async () => {
  a.equal(process.env.SPROUT_TEST, '1')
  process.env.SPROUT_AI_DISABLED = '0'
  for (const name of ['SPROUT_API_KEY', 'SPROUT_ENDPOINT', 'SPROUT_MODEL', 'SPROUT_LOCAL_DISABLED'])
    delete process.env[name]
  delete process.env.SPROUT_DASHSCOPE_API_KEY
  process.env.DASHSCOPE_API_KEY = 'isolated'
  const real = global.fetch
  const host = 'dashscope.aliyuncs.com'
  let fail = 401,
    count = 0
  const log = []
  global.fetch = async (url, opts) => {
    if (!String(url).startsWith('https:')) return real(url, opts)
    a.equal(url.hostname, host)
    a.equal(opts.headers.Authorization, 'Bearer isolated')
    const body = JSON.parse(opts.body)
    a.equal(body.model, 'qwen-plus')
    count++
    a.ok(!opts.body.includes('合成隐私标记'))
    if (typeof fail === 'number' && fail !== 200) return new Response('{}', { status: fail })
    const record = body.messages[1].content
    const future = record.startsWith('{') && JSON.parse(record).target === 15
    const answer =
      fail === 'invalid'
        ? { unsafe: true }
        : record.startsWith('{')
          ? {
              focus: 'hands',
              move: {
                basis: 'age',
                goal: '扶着沙发挪步',
                action: '在稳固沙发旁等宝宝自己挪步。',
                observe: '看看宝宝是否愿意侧移。',
              },
              hands: future
                ? {
                    basis: 'age',
                    goal: '叠两块大积木',
                    action: '把大积木放好，邀请宝宝叠上另一块。',
                    observe: '看看宝宝怎样摆放。',
                  }
                : {
                    basis: 'wave',
                    goal: '主动挥手告别',
                    action: '回应宝宝的挥手，停下来等一等。',
                    observe: '看看宝宝怎样挥手回应。',
                  },
              talk: {
                basis: 'age',
                goal: '听听熟悉的声音',
                action: '面对面叫小名，等宝宝回应。',
                observe: '听听宝宝怎样回应。',
              },
              play: '找到啦，我在这儿！',
            }
          : { wave: true }
    return Response.json({ model: 'qwen-plus', choices: [{ message: { content: JSON.stringify(answer) } }] })
  }
  const u = await require('./check.cjs').demo()
  const base = { mode: 'ai', host, consent: true, fallback: 'local' }
  const ask = (extra = {}) => request({ ...base, op: 'analyze', text: '今天宝宝会挥手再见', ...extra }, u)
  const plan = () => request({ ...base, op: 'personalize' }, u)
  let browser
  try {
    a.equal(await ask({ consent: false }), 422)
    a.equal(await ask({ host: 'other.example' }), 422)
    a.equal((await ask({ text: '宝宝发热' })).usedAI, false)
    a.equal(count, 0)
    let ans = await ask()
    a.equal(ans.model, 'Qwen3-0.6B')
    a.equal(ans.fallback, 401)
    a.equal(ans.facts.wave, true)
    log.push({ error: fail, model: ans.model })
    fail = 200
    ans = await ask()
    a.equal(ans.model, 'qwen-plus')
    a.ok(!ans.fallback)
    Object.assign(u, await request({ op: 'save', facts: ans.facts, note: '合成隐私标记' }, u))
    Object.assign(u, await plan())
    a.equal(u.ai.model, 'qwen-plus')
    a.equal(u.authBlocked, false)
    fail = 'invalid'
    Object.assign(u, await plan())
    a.equal(u.ai.model, 'Qwen3-0.6B')
    a.equal(u.ai.fallback, 503)
    log.push({ error: fail, model: u.ai.model })
    fail = 429
    ans = await ask()
    a.equal(ans.model, 'Qwen3-0.6B')
    a.equal(ans.fallback, 429)
    log.push({ error: fail, model: ans.model })
    fail = 401
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    p.setDefaultTimeout(25000)
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    await p.goto('http://localhost:' + process.env.PORT + '/')
    await click('11 个月')
    await p.locator('.capture textarea').waitFor()
    await p.screenshot({ path: 'evidence/flow-ai.png' })
    await p.setViewportSize({ width: 1366, height: 960 })
    await p.screenshot({ path: 'evidence/flow-ai-desktop.png' })
    await p.setViewportSize({ width: 390, height: 844 })
    await click('AI 建议')
    await click('关闭')
    await p.locator('textarea').fill('今天宝宝会挥手再见')
    const before = count
    await click('范围与选项')
    a.equal(count, before)
    await p.screenshot({ path: 'evidence/flow-privacy.png' })
    await click('关闭')
    a.equal(count, before)
    a.equal(await p.locator('.capture textarea').inputValue(), '今天宝宝会挥手再见')
    await click('同意本次 AI 整理')
    await p.locator('.facts').waitFor()
    a.match(await p.locator('.capture').innerText(), /云端鉴权失败/)
    a.match(await p.locator('.hands .guide-line').innerText(), /待确认.*挥手/)
    a.equal(await p.locator('.hands .known').count(), 0)
    await click('选择月龄')
    await click('15 月龄')
    a.equal(await p.locator('.pending-observation').count(), 0)
    a.match(await p.locator('.garden-hint').innerText(), /回本月确认/)
    await click('回本月')
    a.match(await p.locator('.facts').innerText(), /挥手/)
    a.equal(count, before + 1)
    await click('确认并生成 AI 计划')
    await p.locator('.origin', { hasText: '本机千问' }).waitFor()
    a.equal(count, before + 1)
    fail = 200
    await p.locator('textarea').focus()
    await click('更新建议')
    await click('同意并生成本次计划')
    await p.locator('.origin', { hasText: '云端千问' }).waitFor()
    a.equal(count, before + 2)
    a.equal(await p.locator('.growth-goal').count(), 3)
    a.match(await p.locator('.month-guide .insight').innerText(), /回应宝宝的挥手/)
    a.match(await p.locator('.hands .guide-line').innerText(), /会挥手再见/)
    a.match(await p.locator('.month-guide').innerText(), /主动挥手告别/)
    a.doesNotMatch(await p.locator('.health .guide-line').innerText(), /AI 建议|参考原文/)
    await click('选择月龄')
    await click('15 月龄')
    a.doesNotMatch(await p.locator('.month-guide').innerText(), /会挥手再见|回应宝宝的挥手|云端千问/)
    await click('回本月')
    a.match(await p.locator('.month-guide').innerText(), /回应宝宝的挥手/)
    a.equal(count, before + 2)
    await click('更新建议')
    await click('同意并生成本次计划')
    await p.locator('.toast', { hasText: '本月建议和上次相同' }).waitFor()
    a.equal(count, before + 3)
    await click('选择月龄')
    await click('15 月龄')
    await click('结合宝宝的记录，生成 15 月龄计划')
    a.equal(count, before + 3)
    await click('同意并生成预览')
    await p.locator('.plan-lead').waitFor()
    a.equal(count, before + 4)
    a.match(await p.locator('.hands .growth-goal').innerText(), /积木/)
    a.doesNotMatch(await p.locator('.plan-lead').innerText(), /挥手/)
    await click('回本月')
    a.match(await p.locator('.plan-lead').innerText(), /回应宝宝的挥手/)
    await click('家庭设置')
    await click('清空所有家庭资料')
    await click('确认全部清空')
    await p.getByText('体验示例').waitFor()
    fs.writeFileSync(
      'evidence/routing.json',
      JSON.stringify(
        {
          cloud: 'simulated',
          local: 'actual',
          log,
          ui: 'consent, fallback without second cloud attempt, recovery',
        },
        null,
        2,
      ),
    )
    console.log('Simulated cloud responses, real local fallback, privacy, recovery OK')
  } finally {
    await browser?.close()
    global.fetch = real
    await request({ op: 'clear' }, u)
  }
}
