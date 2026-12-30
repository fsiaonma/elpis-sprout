// 本机临时 TLS 端点，只给合成档案验收使用，不安装系统证书。
const fs = require('node:fs'),
  http = require('node:http'),
  https = require('node:https'),
  a = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { chromium } = require('playwright-core')
module.exports = async function () {
  const dir = fs.mkdtempSync('.test-tls-')
  const cert = dir + '/server.crt',
    key = dir + '/server.key'
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-keyout',
      key,
      '-out',
      cert,
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=DNS:localhost',
    ],
    { stdio: 'ignore' },
  )
  const proxy = https.createServer({ cert: fs.readFileSync(cert), key: fs.readFileSync(key) }, (req, res) => {
    const target = http.request(
      {
        hostname: '127.0.0.1',
        port: process.env.PORT,
        method: req.method,
        path: req.url,
        headers: req.headers,
      },
      (incoming) => {
        res.writeHead(incoming.statusCode, {
          ...incoming.headers,
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'no-referrer',
        })
        incoming.pipe(res)
      },
    )
    target.on('error', () => {
      res.writeHead(502)
      res.end()
    })
    req.pipe(target)
  })
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve))
  const origin = 'https://localhost:' + proxy.address().port
  process.env.SPROUT_HTTPS_ORIGIN = origin
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const q = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 320, height: 740 },
      isMobile: true,
    })
    q.setDefaultTimeout(6000)
    await q.goto(origin + '/view/sprout')
    await q.locator('h1').waitFor()
    const cookies = await q.context().cookies(origin + '/api/sprout')
    a.ok(
      cookies.some((x) => x.name.startsWith('sprout_') && x.httpOnly && x.secure && x.sameSite === 'Strict'),
    )
    a.ok(
      await q.evaluate(
        () => !document.cookie.includes('sprout_') && document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await q.getByRole('button', { name: '体验示例' }).click()
    await q.locator('.month-guide').waitFor()
    await q.reload()
    await q.locator('h1').waitFor()
    await q.getByRole('button', { name: '家庭设置' }).click()
    await q.getByRole('button', { name: '清空所有家庭资料' }).click()
    await q.getByRole('button', { name: '确认全部清空' }).click()
    await q.getByText('体验示例').waitFor()
    console.log('local HTTPS, Secure HttpOnly SameSite, 320px, reload and clear OK')
  } finally {
    delete process.env.SPROUT_HTTPS_ORIGIN
    await browser.close()
    proxy.close()
    fs.rmSync(dir, { recursive: true })
  }
}
