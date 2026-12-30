const { chromium } = require('playwright-core')
const a = require('node:assert/strict')
const { request } = require('./check.cjs')
module.exports = async function infant() {
  a.equal(process.env.SPROUT_TEST, '1')
  const session = await request({ op: 'init' })
  const change = async (fields, op = 'profile') => {
    const res = await request({ op, profile: { region: 'cn', nickname: '', ...fields } }, session)
    if (typeof res === 'number') return res
    Object.assign(session, res)
    return res.now.current.m
  }
  a.equal(await change({ months: 1 }, 'create'), 1)
  for (const n of [0, 25, 1.5]) a.equal(await change({ months: n }), 400)
  for (const n of [24, 8, 1]) a.equal(await change({ months: n }), n)
  const today = session.today
  const dob = (n) => {
    const d = new Date(today)
    d.setUTCMonth(d.getUTCMonth() - n, 1)
    return d.toISOString().slice(0, 10)
  }
  for (const n of [0, 1, 8, 24, 25]) a.equal(await change({ birth: dob(n) }), n === 0 || n > 24 ? 400 : n)
  console.log('API manual + birthday ranges OK')
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(([k]) => !/(KEY|TOKEN|SECRET|CREDENTIAL)/i.test(k)),
    ),
  })
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    p.setDefaultTimeout(6800)
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const click = (name) => btn(name).click()
    const visible = async (n) => {
      await p.locator('.age-select', { hasText: new RegExp('^\\s*' + n + ' 月龄') }).waitFor()
      a.equal(await p.locator('.guide-line').count(), 6)
      a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await p.goto('http://localhost:' + process.env.PORT + '/view/sprout')
    await click('更多月龄')
    a.equal(await p.locator('.pick-age button').count(), 24)
    await click('1 个月')
    await visible(1)
    a.ok(await btn('上一个月').isDisabled())
    a.match(await p.locator('.sleep .guide-line').innerText(), /14–17/)
    await p.locator('.talk .guide-line').click()
    await click('在指南记下喜欢看人脸')
    await btn('更正喜欢看人脸').waitFor()
    await p.reload()
    await visible(1)
    await p.locator('.talk .guide-line').click()
    await btn('更正喜欢看人脸').waitFor()
    await p.locator('.talk .guide-line').click()
    if (process.argv.includes('--live')) {
      await click('AI 建议')
      await click('同意并生成本次计划')
      await p.locator('.plan-lead .origin', { hasText: '云端千问' }).waitFor({ timeout: 35000 })
      console.log(
        '1 month cloud',
        await p.locator('.growth-goal').allInnerTexts(),
        await p.locator('.plan-lead').innerText(),
      )
      a.doesNotMatch(await p.locator('.month-guide').innerText(), /走路|挥手|爬行|独坐|周岁|拍手/)
    }
    await p.locator('.toast').waitFor({ state: 'hidden', timeout: 9000 })
    await p.screenshot({
      path: 'evidence/infant-' + (process.argv.includes('--live') ? 'live' : '1') + '.png',
      fullPage: true,
    })
    await click('选择月龄')
    await click('24 月龄')
    await visible(24)
    a.ok(await btn('下一个月').isDisabled())
    await click('回本月')
    await click('家庭设置')
    await p.locator('.profile-fields summary').click()
    const input = p.locator('.profile-fields input[type=number]')
    a.equal(await input.getAttribute('min'), '1')
    await input.fill('8')
    await click('保存设置')
    await visible(8)
    await p.reload()
    await visible(8)
    await click('下一个月')
    await visible(9)
    console.log('Mobile 1 → 24 → 1 → 8 → 9 OK')
  } finally {
    await browser.close()
  }
}
