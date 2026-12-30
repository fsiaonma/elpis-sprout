const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
async function test() {
  const live = process.argv.includes('--pages')
  const server = live
    ? null
    : await (
        await import('vite')
      ).preview({
        configFile: 'website/vite.config.mjs',
        base: '/elpis-sprout/',
        preview: { host: '127.0.0.1', port: 9177, strictPort: true },
      })
  const root = live ? 'https://fsiaonma.github.io/elpis-sprout/' : 'http://127.0.0.1:9177/elpis-sprout/'
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [1280, 390, 320, 820]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 1280 ? 840 : 850 },
        locale: 'en-US',
        isMobile: width < 600,
        hasTouch: width < 600,
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(live ? 20000 : 4500)
      const errors = []
      p.on('request', (r) => {
        if (
          r.method() !== 'GET' ||
          (!r.url().startsWith(root) && !r.url().startsWith('data:')) ||
          ['xhr', 'fetch', 'websocket'].includes(r.resourceType())
        )
          errors.push(r.url())
      })
      p.on('pageerror', (e) => {
        console.log(e.message)
        errors.push(e.message)
      })
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
      })
      const fit = async () =>
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= window.innerWidth),
          width + 'px overflow ' + p.url(),
        )
      const shot = async (name) => {
        if (live) return
        await p.screenshot({ path: 'evidence/website-' + name + '-' + width + '.png' })
      }
      const chinese = p.getByRole('button', { name: '中文', exact: true })
      const english = p.getByRole('button', { name: 'English', exact: true })
      const language = async (isEnglish) => {
        assert.equal(await (isEnglish ? english : chinese).getAttribute('aria-pressed'), 'true')
        assert.equal(await p.locator('html').getAttribute('lang'), isEnglish ? 'en' : 'zh-CN')
        assert.equal(new URL(p.url()).searchParams.get('lang'), isEnglish ? 'en' : null)
        assert.equal(
          await p.locator('.buddy').getAttribute('aria-label'),
          isEnglish ? 'Say hello to Sprout' : '和小芽打招呼',
        )
        assert.equal(
          /[一-龥]/.test(await p.locator('meta[name="description"]').getAttribute('content')),
          !isEnglish,
        )
      }
      await p.goto(root)
      await p.locator('.meadow').waitFor()
      const checkTitle = async (expected) => {
        const title = p.locator('.hero h1')
        assert.match(await title.innerText(), expected)
        const lines = await title.evaluate((el) =>
          Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
        )
        assert.equal(lines, 2, 'hero headline at ' + width + 'px')
      }
      await checkTitle(/小芽 · AI 育儿助手\s*定制每月成长计划/)
      assert.equal(await p.title(), await p.locator('meta[property="og:title"]').getAttribute('content'))
      await language(false)
      await shot('home')
      await fit()
      if (!live && width === 1280 && process.argv.includes('--cover')) {
        await p.screenshot({
          path: 'website/public/site/cover.png',
          clip: { x: 40, y: 0, width: 1200, height: 630 },
        })
      }
      const demo = p.locator('header nav .demo-link')
      const brand = p.locator('header .brand')
      assert.equal(await demo.innerText(), '在线体验')
      await demo.click()
      await p.locator('.startFamily').waitFor()
      const by = (name) => p.getByRole('button', { name, exact: true })
      const guide = p.locator('.month-guide')
      const age = p.locator('.age-select')
      const input = p.locator('.input-line textarea')
      const englishOnly = async () => {
        const text = await p.locator('body').innerText()
        const leftover = text.split('\n').filter((x) => /[一-龥]/.test(x.replace('中文', '')))
        assert.deepEqual(leftover, [])
      }
      await language(false)
      await fit()
      await shot('start')
      await english.click()
      await language(true)
      await englishOnly()
      await fit()
      await p.locator('.startFamily .brand').click()
      await p.locator('.hero').waitFor()
      await checkTitle(/小芽 Sprout\s*Monthly play plans/)
      assert.equal(await demo.getAttribute('href'), 'demo/?lang=en')
      await chinese.click()
      await language(false)
      for (const [i, phrase] of ['软球', '轻柔', '奶瓶'].entries()) {
        await p.locator('.notes button').nth(i).click()
        assert.ok((await p.locator('.plan').innerText()).includes(phrase))
      }
      await p.locator('.section-top a').click()
      await p.locator('.plan-lead').waitFor()
      assert.match(await guide.innerText(), /奶瓶/)
      await english.click()
      await language(true)
      await englishOnly()
      await fit()
      await brand.click()
      await p.locator('.hero').waitFor()
      await demo.click()
      await by('11 mo').click()
      await guide.waitFor()
      assert.equal(await p.locator('.guide-line').count(), 6)
      await fit()
      await englishOnly()
      await input.fill('Baby is cruising along the sofa')
      await chinese.click()
      assert.equal(await input.inputValue(), 'Baby is cruising along the sofa')
      await input.fill('宝宝开始扶着沙发走了')
      await by('模拟 AI 整理').click()
      await by('确认并查看示例计划').click()
      await p.locator('.plan-lead').waitFor()
      assert.match(await guide.innerText(), /软球/)
      await p.locator('.move .guide-line').click()
      await p.locator('.move summary').last().click()
      assert.ok(await p.locator('.move .guide-refs a').first().isVisible())
      await fit()
      await shot('result')
      await english.click()
      await englishOnly()
      await fit()
      await shot('en')
      await age.click()
      await by('15 mo').click()
      await p.locator('.preview-growth button').click()
      await by('Create preview').click()
      await p.locator('.plan-lead').waitFor()
      assert.doesNotMatch(await guide.innerText(), /soft ball/)
      await englishOnly()
      await fit()
      await by('Today').click()
      assert.match(await guide.innerText(), /soft ball/)
      await chinese.click()
      await by('记下会拍手').click()
      await by('撤销').click()
      assert.equal(await by('记下会拍手').isEnabled(), true)
      await by('家庭设置').click()
      await by('添加宝宝').click()
      await p.locator('.modal input[type=number]').fill('1')
      await by('创建空白计划').click()
      await by('选择月龄').waitFor()
      assert.match(await age.innerText(), /^1 月龄/)
      assert.equal(await p.locator('.last-entry').count(), 0)
      await p.reload()
      await by('体验示例').click()
      await guide.waitFor()
      await shot('demo')
      await fit()
      await by('手机共享').click()
      await p.locator('.modal a').waitFor()
      await by('关闭').click()
      await english.click()
      await language(true)
      await englishOnly()
      await fit()
      if (width === 1280) {
        await by('AI ideas').click()
        await englishOnly()
        await by('Create sample plan').click()
        await p.locator('.plan-lead').waitFor()
        await englishOnly()
        await by('Settings').click()
        await englishOnly()
        await p.getByRole('switch').click()
        await by('Close').click()
        await englishOnly()
        await by('Care brief').click()
        await englishOnly()
        await by('Growth log').click()
        await englishOnly()
        await p.goto(root + 'demo/?lang=en')
        await by('1 mo').click()
        await guide.waitFor()
        for (let n = 1; n <= 24; n++) {
          if (n > 1) await by('Next month').click()
          assert.equal((await age.innerText()).trim(), n + ' mo')
          const remaining = await guide.evaluate((el) => [...new Set(el.textContent.match(/[一-龥]+/g))])
          assert.deepEqual(remaining, [], n + ' mo untranslated ' + remaining.join(','))
        }
      }
      await p.goto(root + 'demo/?story=3&lang=en')
      await p.locator('.plan-lead').waitFor()
      assert.match(await age.innerText(), /15 mo/)
      await englishOnly()
      await p.goto(root + 'demo/')
      await p.locator('.startFamily').waitFor()
      await language(false)
      assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
      assert.deepEqual(errors, [])
      console.log(width + 'px bilingual, replay, source and privacy checks OK')
      await p.close()
    }
  } finally {
    await browser.close()
    await server?.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
