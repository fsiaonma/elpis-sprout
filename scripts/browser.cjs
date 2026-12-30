const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const mobile of [false, true]) {
      const label = mobile ? 'mobile' : 'desktop'
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
        isMobile: mobile,
        hasTouch: mobile,
      })
      const errors = []
      page.on('pageerror', (e) => {
        console.log(e.message)
        errors.push(e)
      })
      page.setDefaultTimeout(4800)
      const button = (name) => page.getByRole('button', { name, exact: true })
      const click = (name) => button(name).click()
      const snap = async (name) => {
        await page.waitForTimeout(250)
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          'overflow',
        )
        await page.screenshot({ path: 'evidence/' + label + '-' + name + '.png', fullPage: !mobile })
      }
      await page.goto('http://localhost:' + (process.env.PORT || 8044) + '/')
      await page
        .locator('h1')
        .waitFor()
        .catch(async (e) => {
          console.log((await page.locator('body').innerText()).slice(0, 300))
          throw e
        })
      await snap('empty')
      await click('体验示例')
      await require('./business/care-tools.cjs')(page)
      await page.locator('textarea').waitFor()
      await snap('start')
      let denied
      await page.route(
        '**/api/sprout',
        async (route) => {
          const body = { ...route.request().postDataJSON(), id: 'unrelated-family' }
          const response = await route.fetch({ postData: body })
          denied = response.status()
          await route.continue()
        },
        { times: 1 },
      )
      if (!process.env.PREVIEW) {
        await click('用示例更新计划')
        await button('返回修改').waitFor()
        await snap('confirm')
        await click('确认并更新计划')
        await page.getByText('计划已更新').waitFor()
        assert.equal(denied, 403)
        await snap('changes')
        await page.locator('.move .guide-line').click()
        await page.locator('.move .guide-action').getByText('给常翻的抽屉装上安全锁').click()
        await page.getByText('参考来源').waitFor()
        await snap('sources')
        await click('关闭')
        await click('照护简报')
        await page.getByText('奶奶的照护简报').waitFor()
        await snap('brief')
        if (!mobile) {
          const printout = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' },
          })
          assert.equal(
            printout.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,
            1,
            '大字简报应在一页内',
          )
        }
        await click('月龄计划')
        await page.locator('textarea').focus()
        await click('试试示例')
        await click('仅本机整理')
        await click('确认并更新计划')
        await page.getByText('计划已更新').waitFor()
        await page.locator('.notice button').first().click()
        await page.getByText('已解决').waitFor()
        await page
          .locator('.modal')
          .getByText(/今天爸爸带/)
          .waitFor()
        await snap('resolved')
        await click('查看本月计划')
        await page.reload()
        await page.locator('.move .guide-line').click()
        await page.getByText('沿着沙发，清出一条扶走路线').waitFor()
        assert.equal(await page.locator('.guide-action').getByText('给常翻的抽屉装上安全锁').count(), 0)
        await click('照护简报')
        await page.getByText('爸爸的照护简报').waitFor()
        await click('月龄计划')
        await click('下一个月')
        await page.locator('.move .guide-line').click()
        await page.locator('.move').getByText('延续').first().waitFor()
        await page.locator('.health .guide-line').click()
        await page.locator('.health').getByText('新增').first().waitFor()
        await snap('next')
        await click('上一个月')
        await page.locator('textarea').fill('今天由妈妈带')
        await page.route('**/api/sprout', (route) => route.abort(), { times: 1 })
        await click('仅本机整理')
        await page.locator('.error').waitFor()
        assert.equal(await page.locator('textarea').inputValue(), '今天由妈妈带')
        await page.locator('.error button').first().click()
        await click('返回修改')
        await page.locator('.move .guide-line').click()
        await page.getByText('沿着沙发，清出一条扶走路线').click()
        await page.locator('.modal select').selectOption({ label: '爸爸' })
        await page.locator('.modal').waitFor({ state: 'hidden' })
        await page.getByText('沿着沙发，清出一条扶走路线').click()
        await click('明天再看')
        await page.locator('.restore-action').click()
        await page.locator('.restore-action').waitFor({ state: 'hidden' })
        await page.locator('.move .action-copy').getByText('沿着沙发，清出一条扶走路线').click()
        await click('已完成')
        await page.locator('.restore-action').waitFor()
        await page.reload()
        await page.locator('.move .guide-line').click()
        await page.locator('.restore-action').click()
        await click('成长记录')
        await page.locator('.record').last().getByText('更正').click()
        await page.locator('.modal .fact-switch [aria-label$="改为否"]').first().click()
        await click('确认并更新计划')
        await page.getByText('计划已更新').waitFor()
        assert.equal(await page.getByText('沿着沙发，清出一条扶走路线').count(), 0)
        await click('添加宝宝')
        await page.locator('.modal input[type=number]').fill('11')
        await click('创建空白计划')
        await page.locator('.modal').waitFor({ state: 'hidden' })
        assert.equal(await page.getByText('沿着沙发，清出一条扶走路线').count(), 0)
        assert.equal(
          await page
            .locator('h1')
            .innerText()
            .then((s) => s.includes('天')),
          false,
        )
        await click('家庭设置')
        await page.locator('.profile-fields summary').click()
        await page.locator('.modal select').first().selectOption({ label: '按生日计算' })
        const day = new Date()
        const birth = new Date(day.getFullYear() - 1, day.getMonth(), Math.min(day.getDate(), 28))
        await page
          .locator('input[type=date]')
          .fill(
            [
              birth.getFullYear(),
              String(birth.getMonth() + 1).padStart(2, '0'),
              String(birth.getDate()).padStart(2, '0'),
            ].join('-'),
          )
        await click('保存设置')
        await page.locator('.health .guide-line').click()
        await page.locator('.guide-action').getByText('带上问题去做周岁体检').waitFor()
        await page.locator('textarea').fill('会挥手再见，家里有绘本，今天爷爷陪，能玩八分钟')
        await click('仅本机整理')
        await click('确认并更新计划')
        await page.getByText('计划已更新').waitFor()
        await click('照护简报')
        await page.getByText('爷爷的照护简报').waitFor()
        await page.getByText('绘本里找一找').waitFor()
        await page.getByText('从挥手再见，聊到眼前的东西').waitFor()
        await snap('birthday')
        await click('月龄计划')
        await page.locator('textarea').fill('突然呼吸困难')
        await page.locator('.alert').waitFor()
        await page.locator('textarea').fill('')
        await click('家庭设置')
        await click('清空所有家庭资料')
        await click('确认全部清空')
        await page.getByText('体验示例').waitFor()
        await page.evaluate(async () => {
          const k = localStorage.sproutSession
          if (!k) throw Error('missing new session')
        })
      }
      assert.equal(errors.length, 0)
      console.log(label, 'OK')
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
module.exports = main
if (require.main === module)
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
