const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
module.exports = async () => {
  assert.equal(process.env.SPROUT_TEST, '1')
  assert.ok(process.argv.includes('--live'))
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(([k]) => !/(KEY|TOKEN|SECRET|CREDENTIAL)/i.test(k)),
    ),
  })
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    p.setDefaultTimeout(28000)
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    const shot = async (name) => {
      await p.locator('.toast').waitFor({ state: 'hidden', timeout: 9000 })
      await p.evaluate(() => window.scrollTo(0, 0))
      await p.waitForTimeout(350)
      await p.screenshot({ path: 'evidence/month-' + name + '.png', fullPage: true })
    }
    const ops = []
    p.on('request', (r) => {
      if (r.url().endsWith('/api/sprout')) ops.push(r.postDataJSON().op)
    })
    await p.goto('http://localhost:' + process.env.PORT + '/view/sprout')
    await click('11 个月')
    for (const [area, skills] of [
      ['move', ['会扶站', '开始扶走']],
      ['hands', ['会拍手', '会挥手再见', '会把玩具放进盒子']],
      ['talk', ['会叫家人']],
    ]) {
      await p.locator('.' + area + ' .guide-line').click()
      for (const name of skills) {
        await click('在指南记下' + name)
        await p.getByRole('button', { name: '更正' + name, exact: true }).waitFor()
      }
    }
    await p.locator('.talk .guide-line').click()
    await click('AI 建议')
    assert.equal(ops.filter((op) => op === 'personalize').length, 0)
    await click('同意并生成本次计划')
    await p.locator('.plan-lead .origin', { hasText: '云端千问' }).waitFor()
    const lead = await p.locator('.plan-lead').innerText()
    const eleven = await p.locator('.month-guide').innerText()
    console.log('11 mo', await p.locator('.growth-goal').allInnerTexts(), lead)
    assert.doesNotMatch(await p.locator('.talk .guide-line').innerText(), /小名|喊名字|叫名字/)
    await shot('11')
    await click('选择月龄')
    await click('15 月龄')
    await click('结合宝宝的记录，生成 15 月龄计划')
    assert.equal(ops.filter((op) => op === 'personalize').length, 1)
    await click('同意并生成预览')
    await p.locator('.plan-lead .origin', { hasText: '云端千问' }).waitFor()
    console.log(
      '15 mo',
      await p.locator('.growth-goal').allInnerTexts(),
      await p.locator('.plan-lead').innerText(),
    )
    assert.notEqual(await p.locator('.month-guide').innerText(), eleven)
    assert.doesNotMatch(await p.locator('.hands .guide-line').innerText(), /会挥手再见/)
    assert.match(await p.locator('.hands .guide-line').innerText(), /叠|摞|搭|堆|放到.+上/)
    assert.doesNotMatch(await p.locator('.talk .guide-line').innerText(), /小名|喊名字|叫名字/)
    await shot('15')
    await p.locator('.hands .guide-line').click()
    await shot('15-hands')
    await click('回本月')
    assert.equal(await p.locator('.plan-lead').innerText(), lead)
    assert.equal(await p.locator('.hands .known button').count(), 3)
    await p.reload()
    await p.locator('.plan-lead').waitFor()
    assert.equal(await p.locator('.plan-lead').innerText(), lead)
    assert.equal(ops.filter((op) => op === 'personalize').length, 2)
    await click('家庭设置')
    await click('清空所有家庭资料')
    await click('确认全部清空')
    await p.getByText('体验示例').waitFor()
    console.log('Isolated cloud plan and month preview OK')
  } finally {
    await browser.close()
  }
}
