const { test } = require('node:test'),
  a = require('node:assert/strict')
const { extract, fold, plan, validate } = require('../dist/core/guide')
const { memory } = require('../dist/core/memory')
const { buildContext } = require('../dist/core/personal')
const day = '2026-12-30',
  e = (day, facts) => ({ day, facts, month: 11 })
test('周岁前后一句话可确认，保留次数区间，不推断因果', () => {
  a.deepEqual(extract('最近宝宝晚上总是醒两三次，白天奶奶带，最近开始长牙，吃饭也没有以前积极了。'), {
    night: true,
    wakes: '2–3',
    carer: '奶奶',
    temporary: false,
    teeth: true,
    appetite: true,
  })
  a.deepEqual(extract('昨晚没醒，吃饭恢复了'), { night: false, appetite: false })
  a.deepEqual(extract('可能在长牙，明天准备观察夜醒'), {})
  a.deepEqual(extract('发烧，夜醒三次'), { risk: true })
  a.throws(() => validate({ wakes: '3' }))
  a.throws(() => validate({ night: true, wakes: '3–2' }))
})
test('按观察日去重、跨周比较，补记不覆盖今天，短期观察到期', () => {
  const events = [
    e(day, { night: false, appetite: false }),
    e('2026-12-29', { night: true, wakes: '2', appetite: true }),
    e('2026-12-29', { night: true }),
    e('2026-12-20', { night: true, teeth: true }),
    e('2026-12-19', { night: true }),
  ]
  const f = fold(events, day)
  a.deepEqual(f, { night: false, appetite: false })
  const m = memory(events, day)
  a.equal(m.days, 4)
  a.deepEqual(m.trends.find((t) => t.key === 'night').recent, { seen: 2, yes: 1 })
  a.deepEqual(m.trends.find((t) => t.key === 'night').previous, { seen: 2, yes: 2 })
  a.ok(!plan(11, f, 'cn').items.some((i) => i.id === 'appetite'))
  a.ok(plan(11, fold(events.slice(1), day), 'cn').items.some((i) => i.id === 'appetite' && i.refs.length))
  a.deepEqual(fold(events, '2027-01-06'), {})
  a.deepEqual(fold(events, 'future', day), {})
})
test('跨月变化超出最近六条仍有依据，删除可遗忘，模型拿不到日期与设备', () => {
  const events = [
    e('2026-10-19', { crawl: true }),
    e('2026-12-13', { stand: true }),
    ...Array.from({ length: 7 }, () => e(day, { minutes: 5 })),
    e(day, { walk: true }),
  ]
  const p = plan(11, fold(events, day), 'cn')
  const ctx = buildContext(11, events, { point: { hidden: true } }, day, p, p)
  a.ok(ctx.memory.milestones.some((t) => t.key === 'crawl' && t.ago > 60))
  a.ok(!JSON.stringify(ctx.memory).includes('2026-'))
  a.ok(!memory(events.slice(1), day).milestones.some((t) => t.key === 'crawl'))
  a.ok(ctx.hidden.includes('point'))
})
test('私有细节只能供本机检索，跨月召回不进云端上下文', () => {
  const { noteCandidates } = require('../dist/core/local')
  const events = [
    { ...e('2026-10-12', { book: true }), note: '合成独有词' },
    ...Array.from({ length: 10 }, () => ({ ...e('2026-12-20', { point: true }), note: '另一条' })),
  ]
  const p = plan(11, {}, 'cn')
  a.ok(noteCandidates(events, day).some((n) => n.note === '合成独有词'))
  a.ok(!JSON.stringify(buildContext(11, events, {}, day, p, p)).includes('合成独有词'))
})
