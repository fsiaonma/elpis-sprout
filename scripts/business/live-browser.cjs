const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
module.exports = async function () {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(([k]) => !/(KEY|TOKEN|SECRET|CREDENTIAL)/i.test(k)),
    ),
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const operations = []
    page.on('request', (r) => {
      if (r.url().endsWith('/api/sprout')) operations.push(r.postDataJSON().op)
    })
    page.on('response', async (r) => {
      if (!r.url().endsWith('/api/sprout')) return
      const op = r.request().postDataJSON().op
      if (!['analyze', 'save', 'personalize'].includes(op)) return
      const data = (await r.json().catch(() => null))?.data
      console.log(op, r.status(), data?.ai?.model || data?.model || '-')
    })
    page.on('pageerror', () => {
      throw Error('page error')
    })
    page.setDefaultTimeout(32000)
    const click = (name) => page.getByRole('button', { name, exact: true }).click()
    const shot = async (name) => {
      await page.waitForTimeout(350)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: 'evidence/qwen-cloud-' + name + '.png' })
    }
    await page.goto('http://localhost:' + process.env.PORT + '/')
    await page.locator('h1').waitFor()
    await click('体验示例')
    await page.locator('textarea').waitFor()
    await shot('start')
    await page
      .locator('textarea')
      .fill('这两天小家伙爱学我们喵喵叫，一看我拿包出门就哭。家里有绘本，今天外公陪九分钟。')
    await page.locator('.permission').waitFor()
    await shot('consent')
    assert.deepEqual(operations, ['init', 'example'])
    await click('同意本次 AI 整理')
    await page.locator('.facts').waitFor()
    await shot('review')
    assert.deepEqual(operations, ['init', 'example', 'analyze'])
    await click('确认并生成 AI 计划')
    await page
      .getByText('云端千问', { exact: true })
      .waitFor()
      .catch(async () => {
        if ((await page.locator('.origin').innerText()) !== '云端千问') throw Error('no personalized result')
      })
    assert.deepEqual(operations, ['init', 'example', 'analyze', 'save', 'personalize'])
    assert.ok(await page.locator('.month-guide .insight').isVisible())
    assert.ok(await page.locator('.month-guide .row-advice:visible').count())
    // Every skill row must show a validated result or an explicit age-only fallback.
    const goals = await page.locator('.growth-goal').count()
    assert.ok(goals >= 1)
    assert.equal(goals + (await page.locator('.guide-line .focus-label', { hasText: '分龄参考' }).count()), 3)
    assert.equal(await page.locator('.talk .growth-goal').count(), 1)
    console.log('Validated AI rows', goals, 'source-only rows', 3 - goals)
    assert.equal(await page.locator('.health .growth-goal,.food .growth-goal,.sleep .growth-goal').count(), 0)
    const result = await page.locator('.month-guide .insight').innerText()
    await shot('result')
    await page.reload()
    await page.getByText('云端千问', { exact: true }).waitFor()
    assert.equal(await page.locator('.month-guide .insight').innerText(), result)
    await shot('plan')
    await page.locator('.talk .guide-line').click()
    assert.match(await page.locator('.talk .plan-basis').innerText(), /模仿发音|绘本|分开时/)
    await shot('evidence')
    await page.locator('.talk .guide-line').click()
    await page.setViewportSize({ width: 1280, height: 980 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot('wide')
    await page.setViewportSize({ width: 390, height: 844 })
    await require('./care-tools.cjs')(page)
    await click('照护简报')
    await page.getByText('外公的照护简报').waitFor()
    await page.locator('.briefAI').waitFor()
    await shot('brief')
    await click('月龄计划')
    await page.setViewportSize({ width: 1440, height: 1020 })
    await shot('desktop')
    await page.route(
      '**/api/sprout',
      (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"success":false}' }),
      { times: 1 },
    )
    await click('重新定制')
    await click('同意并生成本次计划')
    await page.locator('.error').waitFor()
    assert.equal(await page.locator('.origin').innerText(), '云端千问')
    await click('忽略错误')
    await click('家庭设置')
    await click('清空所有家庭资料')
    await click('确认全部清空')
    await page.getByText('体验示例').waitFor()
    console.log('Live browser: consent, AI preview, AI plan, reload, handoff, erase OK')
  } finally {
    await browser.close()
  }
}
