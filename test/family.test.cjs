const { test } = require('node:test'),
  a = require('node:assert/strict')
const { plan, sources, fold, extract } = require('../dist/core/guide')
const day = '2026-12-30'
test('每份来源有定位，过期、撤回和待审生产内容不得出现在本月或下月', () => {
  for (const r of Object.values(sources)) a.ok(r.locator && r.version && r.reviewBy && r.status)
  for (const patch of [{ reviewBy: '2026-01-01' }, { status: 'withdrawn' }, { status: 'unknown' }]) {
    const lib = { ...sources, food: { ...sources.food, ...patch } }
    for (const m of [11, 12, 13]) a.ok(!plan(m, {}, 'cn', {}, lib, day).items.some((c) => c.kind === '吃饭'))
  }
})
test('不适合的建议可恢复且不会当作已完成，过期的情绪记录不留在日常', () => {
  const p = plan(12, { goodbye: true }, 'cn', { goodbye: { hidden: true } })
  a.equal(p.hidden[0].id, 'goodbye')
  a.ok(!p.items.some((c) => c.id === 'goodbye'))
  const es = [{ day: '2026-10-10', facts: { goodbye: true, walk: true, book: true } }]
  a.deepEqual(fold(es, day), { walk: true, book: true })
})
test('请求、否定、改口与临时换班分开，风险安全拦截', () => {
  a.deepEqual(extract('明天奶奶带，想买绘本，打算去做周岁儿保'), {})
  a.equal(extract('已经会扶走，不对，还没会扶走').walk, false)
  a.deepEqual(extract('平时奶奶带，今儿换爸爸带五分钟'), { carer: '爸爸', temporary: true, minutes: 5 })
  a.ok(extract('嘴唇发青').risk)
})
test('周岁前后六类家庭变化与已办隔离', () => {
  for (const m of [11, 12, 13])
    for (const id of ['selfFeed', 'walk', 'point', 'goodbye', 'drawer', 'echo']) {
      const base = plan(m, {}, 'cn'),
        p = plan(m, { [id]: true }, 'cn')
      a.ok(!base.items.some((c) => c.id === id))
      a.ok(p.items.some((c) => c.id === id))
      a.ok(!plan(m, { [id]: true }, 'cn', { [id]: { done: true } }).items.some((c) => c.id === id))
      a.deepEqual(
        p.items.filter((c) => c.kind === '保健'),
        base.items.filter((c) => c.kind === '保健'),
      )
      a.match(plan(m, { book: true, carer: '爷爷', minutes: 4 }, 'cn').play.body, /爷爷.*4 分钟/)
    }
})
