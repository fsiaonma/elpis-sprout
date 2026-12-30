const assert = require('node:assert/strict')
const { randomUUID, randomBytes } = require('node:crypto')
const { chromium } = require('playwright-core')

module.exports = async function firstProfile() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 880 },
        isMobile: width < 500,
        hasTouch: width < 500,
      })
      page.setDefaultTimeout(7500)
      const previous = randomUUID()
      await page.addInitScript(
        ({ previous, key }) => {
          if (!localStorage.sproutKey) {
            localStorage.sproutId = previous
            localStorage.sproutKey = key
          }
        },
        { previous, key: randomBytes(32).toString('hex') },
      )
      const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
      await page.goto('http://localhost:' + process.env.PORT + '/view/sprout')
      await page.getByText('迁移旧版资料', { exact: true }).waitFor()
      const response = page.waitForResponse(
        (r) => r.url().endsWith('/api/sprout') && r.request().postDataJSON()?.op === 'create',
      )
      await click('11 个月')
      const res = await response
      const body = res.request().postDataJSON()
      console.log(width, 'create status', res.status(), 'stale id supplied', body.id === previous)
      assert.ok(res.ok())
      assert.ok(!body.id && !body.legacy)
      const result = (await res.json()).data
      assert.equal(result.now.current.m, 11)
      assert.equal(result.family.demo, false)
      assert.notEqual(result.family.id, previous)
      assert.deepEqual(result.family.entries, [])
      await page.locator('.month-guide').waitFor()
      const resumed = page.waitForResponse(
        (r) => r.url().endsWith('/api/sprout') && r.request().postDataJSON()?.op === 'resume',
      )
      await page.reload()
      const restored = (await (await resumed).json()).data
      assert.equal(restored.family.id, result.family.id)
      await page.locator('.month-guide').waitFor()
      assert.equal(await page.locator('.error').count(), 0)
      assert.ok(await page.evaluate(() => !!localStorage.sproutKey))
      await click('家庭设置')
      await click('清空所有家庭资料')
      const clearing = page.waitForResponse(
        (r) => r.url().endsWith('/api/sprout') && r.request().postDataJSON()?.op === 'clear',
      )
      await click('确认全部清空')
      assert.ok((await clearing).ok())
      await page.getByRole('button', { name: '11 个月', exact: true }).waitFor()
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
