const { test } = require('node:test'),
  a = require('node:assert/strict')
const { age, extract, fold, plan, sources, delta, validate } = require('../dist/core/guide')
const d = '2026-12-30',
  first = '最近开始扶着沙发走，爱翻抽屉，白天奶奶带，今天在家只有十分钟',
  second = '抽屉已装锁，今天由爸爸带，只有五分钟'
const events = [first, second].map((x) => ({ day: d, facts: extract(x) }))
test('本地日历截短月末，闰日与跨年不漂移', () => {
  for (const [birth, today, m, days] of [
    ['2026-01-07', d, 11, 23],
    ['2024-02-29', '2025-02-28', 12, 0],
    ['2024-01-31', '2024-02-29', 1, 0],
    ['2023-01-31', '2023-03-30', 1, 30],
    ['2025-12-31', '2026-01-01', 0, 1],
  ])
    a.deepEqual(age(birth, today), { m, days })
  a.throws(() => age('2025-02-29', d))
  a.throws(() => age('2027-01-01', d))
})
test('同龄独立，家庭事实产生可解释变化，临时条件次日失效', () => {
  const x = fold(events.slice(0, 1), d),
    y = fold(events, d)
  a.equal(x.carer, '奶奶')
  a.equal(x.minutes, 10)
  a.equal(y.carer, '爸爸')
  a.equal(y.minutes, 5)
  const p = plan(11, {}, 'cn'),
    q = plan(11, x, 'cn'),
    r = plan(11, y, 'cn')
  a.ok(!p.items.some((t) => t.id === 'walk'))
  a.deepEqual(
    q.items.slice(0, 2).map((t) => t.id),
    ['drawer', 'walk'],
  )
  a.ok(!r.items.some((t) => t.id === 'drawer'))
  a.ok(r.items.some((t) => t.id === 'walk'))
  a.match(r.play.body, /爸爸/)
  a.match(r.play.body, /5 分钟/)
  a.ok(delta(q, r).some((t) => t.kind === '已解决' && t.id === 'drawer'))
  a.equal(fold(events, '2026-12-31').carer, '奶奶')
  a.equal(fold(events, '2026-12-31').minutes, undefined)
})
test('回放纠错、已办去重、来源与地区降级', () => {
  const f = fold([...events, { day: d, facts: { walk: false } }], d)
  a.ok(!plan(11, f, 'cn').items.some((t) => t.id === 'walk'))
  a.ok(!plan(12, { walk: true }, 'cn', { walk: { done: true } }).items.some((t) => t.id === 'walk'))
  a.equal(plan(12, {}, 'cn', {}, {}).items.length, 0)
  a.equal(plan(12, {}, 'cn', {}, {}).play, null)
  a.ok(
    !plan(12, {}, 'cn', {}, { ...sources, nhc: { ...sources.nhc, valid: false } }).items.some(
      (t) => t.id === 'visit12',
    ),
  )
  a.ok(!plan(12, {}, 'other').items.some((t) => t.id === 'visit12'))
  a.ok(plan(12, {}, 'cn').items.some((t) => t.id === 'visit12'))
})
test('结构化输出拒绝额外字段和越界，风险优先', () => {
  for (const obj of [{ id: 1 }, { minutes: 1234 }, { carer: '随意文字' }, { walk: 'true' }, null])
    a.throws(() => validate(obj))
  a.ok(plan(11, extract('以前会的现在不会了，发烧'), 'cn').alert)
  a.ok(!extract('还不会扶着沙发走').walk)
})
test('订正不把未观察误写为已解决，换班与实际物品影响交接', () => {
  const f = fold(events, d)
  a.equal(f.temporary, true)
  a.equal(fold(events, '2026-12-31').temporary, false)
  a.ok(!delta(plan(11, { drawer: true }, 'cn'), plan(11, {}, 'cn')).some((t) => t.kind === '已解决'))
  a.equal(extract('计划给抽屉装锁').locked, undefined)
  a.match(plan(11, { book: true }, 'cn').play.title, /绘本/)
  a.notEqual(
    plan(11, { minutes: 5 }, 'cn').play.body.split('分钟。')[1],
    plan(11, { minutes: 10 }, 'cn').play.body.split('分钟。')[1],
  )
  a.ok(!plan(13, extract('周岁体检已做完'), 'cn').items.some((t) => t.id === 'review12'))
  a.ok(plan(13, {}, 'cn').items.some((t) => t.id === 'review12'))
  a.ok(plan(12, extract('会挥手再见'), 'cn').items.some((t) => t.id === 'gesture'))
})
test('1～24 月龄分段有来源，稍后恢复，越界无推荐', () => {
  for (let i = 1; i <= 24; i++) {
    const p = plan(i, {}, 'cn')
    a.ok(p.items.length >= 3 && p.play)
    for (const t of [...p.items, p.play]) a.ok(t.refs.every((r) => r.checked && r.from <= i && i <= r.to))
  }
  const actions = { floor: { until: '2026-12-31' } }
  a.equal(plan(11, {}, 'cn', actions, sources, d).paused.length, 1)
  a.equal(plan(11, {}, 'cn', actions, sources, '2026-12-31').paused.length, 0)
  a.equal(plan(25, {}, 'cn').items.length, 0)
})
