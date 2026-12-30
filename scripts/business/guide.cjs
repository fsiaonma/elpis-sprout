const { chromium } = require('playwright-core')
const a = require('node:assert/strict')
module.exports = async function () {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [390, 1168, 320, 820]) {
      const p = await browser.newPage({
        viewport: { width, height: width < 800 ? 844 : 940 },
        isMobile: width < 800,
        hasTouch: width < 800,
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(5200)
      const click = (name) => p.getByRole('button', { name, exact: true }).click()
      const shot = async (n) => {
        await p.waitForTimeout(180)
        await p.screenshot({ path: 'evidence/guide-' + width + '-' + n + '.png' })
        a.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow ' + width)
      }
      await p.goto('http://localhost:' + process.env.PORT + '/view/sprout')
      await click('11 个月')
      await p.locator('.guide-line').first().waitFor()
      const checkSimple = async () => {
        await p.locator('.month-guide').waitFor()
        a.equal(
          await p.locator('nav,aside,.composer,.game,.handover,.record,.brief,.context,.recall').count(),
          0,
        )
        a.doesNotMatch(
          await p.locator('main').innerText(),
          /成长记录|照护简报|今天谁带|记一件新变化|家人可以做什么|其他建议与安全检查/,
        )
        a.equal(await p.locator('.left > *').count(), 1)
        a.equal(await p.locator('.task,.mutedTask').count(), 0)
        const guide = await p.locator('.month-guide').boundingBox()
        const banner = await p.locator('.journey').boundingBox()
        a.ok(Math.abs(guide.width - banner.width) < 2 && Math.abs(guide.x - banner.x) < 2)
      }
      await checkSimple()
      await shot('start')
      for (let m = 1; m <= 24; m++) {
        await click('选择月龄')
        await click(m + ' 月龄')
        await p.locator('.age-select', { hasText: m + ' 月龄' }).waitFor()
        await checkSimple()
        a.equal(await p.locator('.guide-line').count(), 6)
        a.equal((await p.locator('.guide-action').count()) === 0, ![11, 12].includes(m))
      }
      await p.locator('.return-now').click()
      await click('下一个月')
      await p.locator('.food .guide-line').click()
      await p.locator('.food summary').click()
      a.match(await p.locator('.food .guide-body a').first().innerText(), /卫健委/)
      a.equal(await p.locator('.record-keys button').count(), 0)
      await click('上一个月')
      for (const id of ['move', 'talk', 'food', 'health', 'sleep', 'hands']) {
        await p.locator('.' + id + ' .guide-line').click()
        a.equal(await p.locator('.guide-body:visible').count(), 1)
        const body = p.locator('.' + id + ' .guide-body')
        a.ok(await body.locator('.guide-part').first().locator('p').innerText())
        a.match(await body.innerText(), /家长怎么做/)
        a.match(await body.innerText(), /还没有确认的记录/)
        a.match(await body.innerText(), ['move', 'talk', 'hands'].includes(id) ? /宝宝已会/ : /家里已记录/)
      }
      await shot('hands')
      await p.locator('.hands .action-copy').getByText('出门时挥挥手，等宝宝回应').click()
      await click('已完成')
      await p.locator('.hands .restore-action').waitFor()
      a.equal(await p.locator('.hands .known').count(), 0)
      await p.locator('.hands .restore-action').click()
      await p.locator('.hands .restore-action').waitFor({ state: 'detached' })
      await click('在指南记下会拍手')
      a.equal(await p.locator('.modal').count(), 0)
      await p.locator('.hands .known').waitFor()
      await p.locator('.toast').waitFor({ state: 'hidden', timeout: 8500 })
      await shot('confirmed')
      await p.reload()
      await p.locator('.hands .guide-copy small').waitFor()
      a.match(await p.locator('.hands .guide-copy').innerText(), /轮流拍手/)
      await checkSimple()
      await p.locator('.hands .guide-line').click()
      await click('下一个月')
      a.match(await p.locator('.hands .family-observation').innerText(), /目前已会.*会拍手/s)
      a.equal(await p.locator('.record-keys button').count(), 0)
      await click('选择月龄')
      await click('10 月龄')
      a.ok(await p.locator('.hands .guide-body').isVisible())
      a.doesNotMatch(await p.locator('.hands .family-observation').innerText(), /会拍手/)
      await p.locator('.return-now').click()
      await click('更正会拍手')
      await click('会拍手，改为否')
      await click('确认并更新计划')
      await p.locator('.hands .known').waitFor({ state: 'detached' })
      await p.reload()
      await checkSimple()
      a.equal(await p.locator('.hands .guide-copy small').count(), 0)
      await require('./care-tools.cjs')(p)
      await p.reload()
      await p.locator('.composer textarea').fill('突然呼吸困难')
      await p.locator('.alert').waitFor()
      a.equal(await p.locator('.guide-line').count(), 0)
      await p.locator('.composer textarea').fill('')
      await click('照护简报')
      await p.locator('.brief').waitFor()
      await require('./care-tools.cjs')(p, false)
      await checkSimple()
      await p.reload()
      await checkSimple()
      a.deepEqual(errors, [])
      await p.close()
      console.log(width, 'guide ok')
    }
  } finally {
    await browser.close()
  }
}
