const { chromium } = require('playwright-core')
const a = require('node:assert/strict')
const fs = require('node:fs')
module.exports = async function () {
  process.env.SPROUT_AI_DISABLED = '0'
  for (const k of [
    'SPROUT_API_KEY',
    'SPROUT_MODEL',
    'SPROUT_ENDPOINT',
    'SPROUT_DASHSCOPE_API_KEY',
    'DASHSCOPE_API_KEY',
    'DEEPSEEK_API_KEY',
  ])
    delete process.env[k]
  delete process.env.SPROUT_LOCAL_DISABLED
  const original = global.fetch
  let external = 0
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https:')) {
      external++
      throw Error('unexpected cloud call')
    }
    return original(url, opts)
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    page.setDefaultTimeout(32000)
    const click = (name) => page.getByRole('button', { name, exact: true }).click()
    const errors = [],
      calls = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', async (res) => {
      if (!res.url().endsWith('/api/sprout')) return
      const post = res.request().postDataJSON()
      const json = ['analyze', 'personalize'].includes(post.op) ? await res.json() : {}
      calls.push({
        op: post.op,
        status: res.status(),
        host: post.host,
        model: json.data?.ai?.model,
        usedAI: json.data?.usedAI,
        elapsed: Math.round(res.request().timing().responseStart),
      })
    })
    const shot = async (name) => {
      await page.locator('.toast').waitFor({ state: 'hidden' })
      await page.waitForTimeout(300)
      a.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: 'evidence/qwen-' + name + '.png', fullPage: true })
    }
    await page.goto('http://localhost:' + process.env.PORT + '/')
    await click('11 个月')
    await require('./care-tools.cjs')(page)
    await page
      .locator('textarea')
      .fill('最近晚上总是醒两三次，白天奶奶带，最近开始长牙，吃饭也没有以前积极了。')
    await click('本机千问整理')
    await page.locator('.facts').waitFor()
    a.match(await page.locator('.facts').innerText(), /2–3/)
    await shot('review')
    const date = new Date()
    date.setDate(date.getDate() - 2)
    await page.locator('.observed input').fill(date.toLocaleDateString('sv-SE'))
    await click('确认并生成 AI 计划')
    await page.locator('.origin', { hasText: '本机千问' }).waitFor()
    await page.reload()
    await page.locator('.origin', { hasText: '本机千问' }).waitFor()
    await page.locator('.food .guide-line').click()
    await page.getByText('下一餐，留意宝宝什么时候想停').first().waitFor()
    await shot('plan')
    await click('照护简报')
    const first = await page.locator('.briefAI').innerText()
    await click('月龄计划')
    await page.locator('textarea').fill('昨晚没醒，吃饭恢复了，今天爸爸陪，只有五分钟。')
    await click('本机千问整理')
    await click('确认并生成 AI 计划')
    await page.locator('.notice').getByText('计划已更新').waitFor()
    await page.locator('.origin', { hasText: '本机千问' }).waitFor()
    a.equal(await page.getByText('下一餐，留意宝宝什么时候想停').count(), 0)
    await click('照护简报')
    const second = await page.locator('.briefAI').innerText()
    a.notEqual(first, second)
    await shot('handoff')
    await click('成长记录')
    await page.locator('.memo').waitFor()
    a.match(await page.locator('.memo').innerText(), /1 \/ 2/)
    await shot('memory')
    await page.locator('.record').first().getByText('撤销这条').click()
    await click('查看本月计划')
    await page.locator('.origin', { hasText: '本机建议' }).waitFor()
    await page.locator('.food .guide-line').click()
    await page.getByText('下一餐，留意宝宝什么时候想停').first().waitFor()
    await page.locator('textarea').fill('今天她冲着我挥挥小手说拜拜')
    await click('本机千问整理')
    await page.locator('.facts').waitFor()
    a.match(await page.locator('.facts').innerText(), /挥手再见/)
    await click('返回修改')
    await page.locator('textarea').fill('家里有绘本')
    await click('规则整理')
    await page.locator('.facts').click()
    await page.locator('.noteEditor summary').click()
    await page.locator('.noteEditor textarea').fill('她在绘本里最喜欢找黄色的小鸭子')
    const prior = new Date()
    prior.setDate(prior.getDate() - 45)
    await page.locator('.modal input[type=date]').fill(prior.toLocaleDateString('sv-SE'))
    await page.locator('.modal .primary').click()
    await page.locator('.modal').waitFor({ state: 'hidden' })
    await page.locator('.composer textarea').focus()
    await click('本机千问定制')
    await page.locator('.origin', { hasText: '本机千问' }).waitFor()
    await page.locator('.recall').getByText('她在绘本里最喜欢找黄色的小鸭子').waitFor()
    await shot('recall')
    await click('成长记录')
    await page.getByText('她在绘本里最喜欢找黄色的小鸭子', { exact: true }).waitFor()
    await click('家庭设置')
    await click('清空所有家庭资料')
    await click('确认全部清空')
    await page.getByText('体验示例').waitFor()
    a.equal(external, 0)
    a.deepEqual(errors, [])
    a.equal(calls.filter((c) => c.usedAI === true).length, 3)
    a.equal(calls.filter((c) => c.op === 'personalize' && c.model === 'Qwen3-0.6B').length, 3)
    fs.writeFileSync(
      'evidence/local-inference.json',
      JSON.stringify({ calls, external, first, second }, null, 2),
    )
    console.log(
      'Local Qwen3-0.6B actual inference x6, memory, backdate, refresh, correction, clear, zero external OK',
    )
  } catch (e) {
    console.log(e.message)
    throw e
  } finally {
    global.fetch = original
    await browser.close()
  }
}
