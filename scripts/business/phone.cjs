const { chromium } = require('playwright-core')
const { PNG } = require('pngjs')
const jsqr = require('jsqr')
const a = require('node:assert/strict'),
  fs = require('node:fs')
const { X509Certificate, createHash } = require('node:crypto')
const gateway = require('../../dist/core/phone')
module.exports = async function () {
  if (process.env.SPROUT_TEST !== '1') throw Error('只在隔离测试实例运行')
  const realFetch = global.fetch
  let attempts = 0
  process.env.SPROUT_AI_DISABLED = '0'
  process.env.SPROUT_LOCAL_DISABLED = '1'
  process.env.SPROUT_API_KEY = 'fixture'
  process.env.SPROUT_MODEL = 'fixture'
  process.env.SPROUT_ENDPOINT = 'https://model.invalid/chat'
  global.fetch = async (url, opt) => {
    if (String(url) !== process.env.SPROUT_ENDPOINT) return realFetch(url, opt)
    attempts++
    return new Response('{}', { status: 402 })
  }
  const server = await gateway.startPhone(0)
  const origin = gateway.phone.origin
  const cert = new X509Certificate(fs.readFileSync('.test-data/phone/' + new URL(origin).hostname + '.crt'))
  const pin = createHash('sha256')
    .update(cert.publicKey.export({ type: 'spki', format: 'der' }))
    .digest('base64')
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-proxy-server', '--ignore-certificate-errors-spki-list=' + pin],
  })
  const errors = []
  async function page(mobile) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1360, height: 950 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400)
        console.log(
          'HTTP',
          r.status(),
          new URL(r.url()).pathname,
          r.request().method() === 'POST' ? r.request().postDataJSON().op : '',
        )
    })
    return p
  }
  const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
  const snap = async (p, n) => {
    await p.waitForTimeout(230)
    a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await p.screenshot({ path: 'evidence/phone-' + n + '.png' })
  }
  async function scan(p) {
    const img = p.locator('.pairQr img')
    const { data, width, height } = PNG.sync.read(await img.screenshot())
    const qr = jsqr(new Uint8ClampedArray(data), width, height)
    a.ok(qr, 'QR must decode')
    a.equal(new URL(qr.data).origin, origin)
    a.match(new URL(qr.data).hash, /^#pair=[a-f0-9]{64}$/)
    return qr.data
  }
  try {
    const mac = await page(false),
      phone = await page(true)
    await mac.goto('http://localhost:' + process.env.PORT + '/')
    await mac.locator('summary').first().click()
    await mac.getByPlaceholder('不用真实姓名').fill('果果')
    await click(mac, '11 个月')
    await require('./care-tools.cjs')(mac)
    await mac.locator('textarea').waitFor()
    await mac.locator('.modal').waitFor({ state: 'hidden' })
    await mac.goto('http://localhost:' + process.env.PORT + '/view/sprout#share')
    await mac.locator('.pairQr').waitFor()
    await snap(mac, 'qr')
    const url = await scan(mac)
    await phone.goto(url)
    await phone
      .locator('.pin')
      .waitFor()
      .catch(async (e) => {
        console.log((await phone.locator('body').innerText()).slice(0, 160))
        throw e
      })
    a.equal(phone.url(), origin + '/')
    const digits = await phone.locator('.pin').innerText()
    a.match(digits, /^\d{6}$/)
    a.ok(!(await phone.locator('body').innerText()).includes('果果'))
    await snap(phone, 'connect')
    await mac.getByText(digits).waitFor()
    await snap(mac, 'confirm')
    await click(mac, '数字一致，允许家人照护')
    await phone.locator('h1').waitFor()
    a.ok((await phone.locator('body').innerText()).includes('果果'))
    a.equal(await phone.getByRole('button', { name: '手机共享' }).count(), 0)
    const cookies = await phone.context().cookies(origin + '/api/sprout')
    a.ok(
      cookies.some(
        (c) => c.secure && c.httpOnly && c.sameSite === 'Strict' && c.name === 'sprout_' + process.env.PORT,
      ),
    )
    await require('./care-tools.cjs')(phone)
    await click(phone, '今天谁带')
    await click(phone, '奶奶')
    await click(phone, '10 分钟')
    await click(phone, '保存今天的安排')
    await phone.locator('.quick').getByText(/奶奶/).waitFor()
    await mac.locator('.quick').getByText(/奶奶/).waitFor()
    await phone.reload()
    await phone.locator('.quick').getByText(/奶奶/).waitFor()
    await snap(phone, 'daily')
    console.log('LAN HTTPS, actual QR decode, match, carer permissions, phone → desktop sync and reload OK')
    const brief = await page(true)
    await brief.goto(origin)
    await brief.locator('.pin').waitFor()
    const manual = await brief.locator('.pin').innerText()
    await click(mac, '手机共享')
    await click(mac, '只看简报')
    await click(mac, '输入手机配对码')
    await mac.getByLabel('手机配对码').fill(manual)
    await click(mac, '确认连接 · 只看简报')
    await brief.getByText('奶奶的照护简报').waitFor()
    a.equal(await brief.locator('textarea').count(), 0)
    await snap(brief, 'readonly')
    await click(mac, '奶奶带 · 换班')
    await click(mac, '爸爸')
    await click(mac, '5 分钟')
    await click(mac, '保存今天的安排')
    await brief.getByText('爸爸的照护简报').waitFor()
    await phone.locator('.quick').getByText(/爸爸/).waitFor()
    console.log('manual code, read only, desktop → two phones sync OK')
    await click(mac, '手机共享')
    const owner = await page(true)
    await owner.goto(await scan(mac))
    await click(mac, '我的手机')
    await click(mac, '数字一致，允许我的手机')
    await owner.getByRole('button', { name: '手机共享' }).waitFor()
    await require('./care-tools.cjs')(owner)
    await owner.locator('textarea').fill('今天爷爷带五分钟')
    await click(owner, '用 AI 整理')
    a.equal(attempts, 0)
    await click(owner, '同意本次 AI 整理与定制')
    await owner.locator('.facts').waitFor()
    await owner.getByText(/以下由家庭电脑按规则整理/).waitFor()
    a.equal(attempts, 1)
    a.match(await owner.locator('.quote').innerText(), /今天爷爷带五分钟/)
    await click(owner, '确认并更新计划')
    await brief.getByText('爷爷的照护简报').waitFor()
    a.equal(attempts, 1)
    console.log('mocked AI 402, local review, no extra external attempt and shared plan OK')
    await click(owner, '手机共享')
    await owner.locator('.pairQr').waitFor()
    await snap(owner, 'share')
    await click(owner, '管理已连接的设备')
    await owner.locator('.device').filter({ hasText: '照护人' }).getByText('撤销访问').click()
    await phone.getByText(/已过期或被撤销/).waitFor()
    a.equal(await phone.locator('h1').count(), 0)
    await click(mac, '家庭设置')
    await click(mac, '清空所有家庭资料')
    await click(mac, '确认全部清空')
    await brief.getByText(/已过期或被撤销/).waitFor()
    a.deepEqual(errors, [])
    console.log('owner pairing, phone-side management, revoke and clear invalidate connected views OK')
  } finally {
    global.fetch = realFetch
    await browser.close()
    server.close()
    server.closeAllConnections()
  }
}
