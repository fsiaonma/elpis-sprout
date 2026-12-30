const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
module.exports = async function flow() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [390, 1366, 320, 820]) {
      const p = await browser.newPage({
        viewport: { width, height: width < 800 ? 844 : 920 },
        isMobile: width < 800,
        hasTouch: width < 800,
      })
      const errors = [],
        ops = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('request', (r) => {
        if (r.url().endsWith('/api/sprout')) ops.push(r.postDataJSON().op)
      })
      const click = (name) => p.getByRole('button', { name, exact: true }).click()
      const shot = async (stage) => {
        await p.waitForTimeout(330)
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          'overflow ' + width,
        )
        await p.screenshot({ path: 'evidence/flow-' + width + '-' + stage + '.png' })
      }
      p.setDefaultTimeout(6000)
      await p.goto('http://localhost:' + process.env.PORT + '/view/sprout')
      await p.getByRole('button', { name: '11 个月', exact: true }).waitFor()
      await shot('welcome')
      await click('11 个月')
      const box = p.getByRole('textbox', { name: '新变化' })
      await box.waitFor()
      assert.equal(await p.locator('nav, aside, .age-track:visible').count(), 0)
      await shot('home')
      await click('家庭设置')
      await shot('settings')
      await click('关闭')
      await click('和小芽打招呼')
      await click('记下会拍手')
      await p.locator('.hands .guide-copy small').waitFor()
      assert.equal(await p.locator('.modal').count(), 0)
      await click('撤销')
      await p.locator('.hands .guide-copy small').waitFor({ state: 'detached' })
      await box.fill('最近开始扶着沙发走，爱翻抽屉')
      assert.ok(!ops.includes('analyze'))
      await p.locator('.line-preview').waitFor()
      assert.equal(ops.filter((op) => op === 'save').length, 1)
      assert.equal(await p.locator('main input:visible,main select:visible').count(), 0)
      await shot('review')
      await click('选择月龄')
      await click('15 月龄')
      assert.match(await p.locator('.garden-hint').innerText(), /回本月继续输入/)
      await click('回本月')
      assert.equal(await box.inputValue(), '最近开始扶着沙发走，爱翻抽屉')
      assert.equal(ops.filter((op) => op === 'save').length, 1)
      await click('记下来')
      await p.locator('.move .guide-copy small').waitFor()
      await p.reload()
      await p.locator('.move .guide-copy small').waitFor()
      await shot('memory')
      await click('查看已确认的记录')
      await p.locator('.record').waitFor()
      await click('回到月龄计划')
      await p.locator('.hands .guide-line').click()
      for (const label of ['会拍手', '会挥手再见', '会把玩具放进盒子']) {
        await click('在指南记下' + label)
        await p.getByRole('button', { name: '更正' + label }).waitFor()
      }
      await click('下一个月')
      await p.locator('.return-now').waitFor()
      assert.equal(await box.count(), 0)
      await click('选择月龄')
      await shot('months')
      await click('15 月龄')
      assert.match(await p.locator('.journey h1').innerText(), /15.*月龄/)
      assert.match(await p.locator('.hands .guide-copy').innerText(), /叠/)
      assert.ok(await p.locator('.hands .guide-body').isVisible())
      assert.equal(await p.locator('.hands .known').innerText(), '会拍手')
      assert.doesNotMatch(await p.locator('.hands .family-practice').innerText(), /拍手/)
      assert.equal(await p.locator('.guide-body button:visible').count(), 0)
      await p.locator('.toast').waitFor({ state: 'hidden', timeout: 8500 })
      await shot('stage')
      await p.locator('.return-now').click()
      assert.equal(await p.locator('.hands .known button').count(), 3)
      assert.match(await p.locator('.journey h1').innerText(), /11/)
      await p.locator('.hands .guide-line').click()
      await box.fill('今天在花园看了一朵蓝色的小花')
      await click('只存原话')
      await p.locator('.toast').waitFor()
      await click('查看已确认的记录')
      await p.locator('.record .privateNote').getByText('今天在花园看了一朵蓝色的小花').waitFor()
      await click('回到月龄计划')
      await box.fill('突然呼吸困难')
      await p.locator('.alert').waitFor()
      assert.equal(await p.locator('.guide-line').count(), 0)
      await box.fill('')
      await p.locator('.guide-line').first().waitFor()
      assert.ok(!ops.includes('personalize'))
      assert.deepEqual(errors, [])
      await p.close()
      console.log(width, 'simple flow OK')
    }
  } finally {
    await browser.close()
  }
}
