const fs = require('node:fs')
require('@fsiaonma/elpis').frontendBuild('production')
process.once('beforeExit', () => {
  if (process.exitCode) return
  const file = 'app/public/dist/entry.sprout.tpl'
  fs.writeFileSync(
    file,
    fs
      .readFileSync(file, 'utf8')
      .replace('<html class="dark">', '<html lang="zh-CN">')
      .replace(
        '<head>',
        '<head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">',
      )
      .replace('/static/logo.png', '/seed.svg'),
  )
})
