const { sources, usable, plan } = require('../dist/core/guide')
const { monthly } = require('../dist/core/months')
const fs = require('node:fs')
const day = new Date().toLocaleDateString('sv-SE')
const pending = Object.entries(sources)
  .filter(([, s]) => !usable(s, day, true))
  .map(([key]) => key)
const items = {}
for (let m = 1; m <= 24; m++)
  for (const facts of [
    {},
    { appetite: true, night: true },
    { drawer: true, walk: true, book: true },
    {
      stand: true,
      point: true,
      echo: true,
      wave: true,
      find: true,
      selfFeed: true,
      goodbye: true,
    },
    { crawl: true },
  ]) {
    const p = plan(m, facts, 'cn', {}, sources, day)
    for (const item of [...p.items, p.play].filter(Boolean)) {
      const key = [item.id, item.title, item.body].join('|')
      const row = (items[key] ??= {
        id: item.id,
        title: item.title,
        body: item.body,
        months: [],
        sources: [],
      })
      if (!row.months.includes(m)) row.months.push(m)
      for (const ref of item.refs) if (!row.sources.includes(ref.name)) row.sources.push(ref.name)
    }
  }
for (let m = 1; m <= 24; m++)
  for (const row of monthly(m, 'cn', day)) {
    const id = 'guide-' + m + '-' + row.id
    items[id] = {
      id,
      title: row.title,
      body: row.reference + ' ' + row.action + ' ' + row.detail,
      months: [m],
      sources: row.refs.map((s) => s.name),
    }
  }
fs.writeFileSync(
  'evidence/review.json',
  JSON.stringify({ day, sources, items: Object.values(items) }, null, 2),
)
console.log(Object.keys(items).length, '个文案样本', pending.length, '项来源未获有效专业审核')
if (process.argv.includes('--release')) {
  const missing = ['professional', 'privacy', 'security', 'devices', 'pilot'].filter(
    (x) => !fs.existsSync('approvals/' + x + '.md'),
  )
  if (pending.length || missing.length) {
    console.error('禁止公开发布，缺少放行记录', missing)
    process.exitCode = 1
  }
}
