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
        if (r.method() !== 'GET' || !r.url().startsWith(root)) errors.push(r.url())
      })
      p.on('pageerror', (e) => errors.push(e.message))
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
      await p.locator('.paper').waitFor()
      await language(false)
      assert.equal(await p.locator('header .home, header nav').count(), 0)
      assert.doesNotMatch(await p.locator('header').innerText(), /回官网/)
      await brand.locator('img').click()
      await p.locator('.hero').waitFor()
      await p.locator('.buddy').click()
      await p.locator('.buddy.hello').waitFor()
      await english.click()
      await language(true)
      await fit()
      await checkTitle(/小芽 Sprout\s*Monthly play plans/)
      await chinese.click()
      await language(false)
      for (const [i, phrase] of ['软球', '轻柔', '奶瓶'].entries()) {
        await p.locator('.notes button').nth(i).click()
        assert.ok((await p.locator('.plan').innerText()).includes(phrase))
      }
      await p.locator('.section-top a').click()
      await p.locator('.paper').waitFor()
      assert.equal(
        await p
          .locator('.chapters [aria-pressed=true]')
          .innerText()
          .then((x) => x.includes('指东西')),
        true,
      )
      await p.locator('.chapters button').first().click()
      await shot('demo')
      for (let i = 0; i < 4; i++) {
        await p.locator('.paper .cta').click()
        await p.locator('.result').waitFor()
        await p.locator('.why').click()
        assert.ok(
          (await p.locator('.evidence a').getAttribute('href')).endsWith(
            i === 3 ? '15-months.html' : '1-year.html',
          ),
        )
        await fit()
        if (!i) await shot('result')
        if (i === 2) {
          const title = p.locator('.result h2')
          const before = await title.innerText()
          await english.click()
          await language(true)
          assert.equal(await title.innerText(), 'Name the object they point to')
          assert.equal(new URL(p.url()).searchParams.get('story'), '2')
          assert.ok(await p.locator('.evidence').isVisible())
          await chinese.click()
          await language(false)
          assert.equal(await title.innerText(), before)
        }
        if (i < 3) await p.locator('.paper .cta').click()
      }
      await p.locator('.paper .ghost').click()
      await english.click()
      await language(true)
      await p.locator('.paper .cta').click()
      await fit()
      await brand.click()
      await p.locator('.hero').waitFor()
      await checkTitle(/小芽 Sprout\s*Monthly play plans/)
      assert.equal(await demo.innerText(), 'Live Demo')
      assert.ok(await demo.isVisible())
      assert.equal(await demo.getAttribute('href'), 'demo/?lang=en&story=0')
      await demo.click()
      await p.locator('.paper').waitFor()
      await language(true)
      await p.reload()
      await p.locator('.paper').waitFor()
      await language(true)
      await p.goto(root + 'demo/')
      await p.locator('.paper').waitFor()
      await language(false)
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
