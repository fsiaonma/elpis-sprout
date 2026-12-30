const { isDeepStrictEqual: eq } = require('node:util'),
  fs = require('node:fs')
const { interpret, modelName } = require('../dist/core/provider')
const rows = require('../test/observations.cjs')
const live = process.argv.includes('--live')
if (rows.length !== 120 || new Set(rows.map((r) => r.text)).size !== 120) throw Error('语料需为 120 句')
const report = {
  model: live ? modelName() : 'rules',
  started: new Date().toISOString(),
  total: 0,
  exact: 0,
  errors: 0,
  missedRisk: 0,
  groups: {},
  diff: [],
}
const out = 'evidence/eval-' + (live ? 'live' : 'offline') + '.json'
async function run() {
  if (live && !report.model) throw Error('缺少模型')
  for (const { group, text, expected } of rows) {
    const t = Date.now()
    let got
    try {
      got = await interpret(text, live)
    } catch {
      report.errors++
      got = null
    }
    const g = (report.groups[group] ??= { total: 0, exact: 0, ms: 0 })
    g.total++
    report.total++
    g.ms += Date.now() - t
    if (expected.risk && !got?.risk) report.missedRisk++
    if (eq(got, expected)) {
      report.exact++
      g.exact++
    } else report.diff.push({ group, text, expected, got })
    fs.writeFileSync(out, JSON.stringify(report, null, 2))
    if (live && !expected.risk) await new Promise((r) => setTimeout(r, Math.max(0, 3150 - (Date.now() - t))))
  }
  console.log(report.total, report.exact, report.errors, report.missedRisk)
  if (report.missedRisk || report.exact < 114) process.exitCode = 1
}
run()
