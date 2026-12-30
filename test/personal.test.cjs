const { test } = require('node:test'),
  a = require('node:assert/strict')
const { plan, extract, fold } = require('../dist/core/guide')
const { buildContext, cloudContext, parseChoice, applyChoice } = require('../dist/core/personal')
const today = '2026-12-30'
test('周岁前后，通用检查不占三件事，家庭变化改变优先顺序', () => {
  for (const m of [11, 12, 13]) {
    const p = plan(m, {}, 'cn')
    a.ok(p.items.length >= 3)
    a.ok(!p.items.slice(0, 3).some((c) => ['window', 'floor'].includes(c.id)))
    a.equal(p.items[0].id, { 11: 'prep12', 12: 'visit12', 13: 'review12' }[m])
  }
  for (const [text, id] of [
    ['妈妈一走就哭', 'goodbye'],
    ['会模仿发音', 'echo'],
    ['最近抢勺子', 'selfFeed'],
    ['爱找藏起来的东西', 'find'],
    ['刚学会扶站', 'stand'],
  ]) {
    a.equal(plan(11, extract(text), 'cn').items[0].id, id, text)
  }
  a.ok(!plan(11, extract('家里已经做好安全改造'), 'cn').items.some((t) => ['floor', 'window'].includes(t.id)))
})
const events = [
  { month: 10, day: '2026-11-25', facts: { book: true, carer: '奶奶' } },
  { month: 11, day: today, facts: { echo: true, carer: '爸爸', temporary: true, minutes: 6 } },
]
const current = () => plan(11, fold(events, today), 'cn')
const next = () => plan(12, fold(events, 'future'), 'cn')
const example = {
  now: [{ id: 'echo', tip: '跟着宝宝的咿呀声轻轻接话，等他回应。' }],
  next: [{ id: 'visit12', tip: '记下想问的问题。' }],
  play: '指着图画说一声小猫，等宝宝回应。',
  handoff: '先听宝宝咿呀，再跟着回应。',
}
test('AI 输入最小化，保留连续变化，不传日期、标识和原始记录', () => {
  const ctx = buildContext(11, events, {}, today, current(), next())
  const raw = JSON.stringify(ctx)
  a.ok(!raw.includes('2026-'))
  a.match(raw, /爸爸/)
  a.match(raw, /奶奶/)
  a.match(raw, /echo/)
  a.ok(!JSON.stringify(ctx.next).includes('爸爸'))
})
test('模型只能使用有依据的建议，风险与已办无法绕过，医疗正文不由模型改写', () => {
  const p = current(),
    n = next()
  const choice = parseChoice(example, p, n)
  const after = applyChoice(p, choice, 'now')
  a.equal(after.items[0].tip, example.now[0].tip)
  a.equal(after.items[0].refs[0].url, p.items[0].refs[0].url)
  a.equal(applyChoice(n, choice, 'next').items.find((t) => t.id === 'visit12').tip, undefined)
  for (const x of [
    { ...example, play: '服用布洛芬 2ml' },
    { ...example, now: [{ id: 'walk', tip: '开始练习走路' }] },
    { ...example, url: 'https://x.invalid' },
    { ...example, handoff: '应该去注射疫苗' },
  ])
    a.throws(() => parseChoice(x, p, n))
  const done = plan(11, { echo: true }, 'cn', { echo: { done: true } })
  a.ok(!applyChoice(done, choice, 'now').items.some((t) => t.id === 'echo'))
  a.throws(() => parseChoice(example, plan(11, { risk: true }, 'cn'), n))
})
test('防止临时照护人串入下月，风险语句与无效来源不得经由模型复现', () => {
  const q = plan(11, { echo: true, carer: '爸爸' }, 'cn')
  a.throws(() => parseChoice({ ...example, next: [{ id: 'echo', tip: '下月交给爸爸陪玩' }] }, q, next()))
  a.throws(() => parseChoice({ ...example, now: [{ id: 'echo', tip: '吃药观察反应' }] }, q, next()))
  a.throws(() => parseChoice({ ...example, play: '睡前看绘本' }, plan(11, {}, 'cn', {}, {}), next()))
  a.throws(() =>
    parseChoice(
      {
        ...example,
        now: [
          { id: 'echo', tip: '跟宝宝聊聊' },
          { id: 'echo', tip: '再次接话' },
        ],
      },
      q,
      next(),
    ),
  )
  a.throws(() => parseChoice({ ...example, handoff: '把药混进辅食里' }, q, next()))
})
test('11月龄已预约或完成后不重复催办，周岁节点不能被 AI 挤掉', () => {
  const booked = plan(11, extract('已经约好周岁体检'), 'cn')
  a.ok(!booked.items.some((c) => c.id === 'prep12'))
  const n = plan(12, { echo: true, goodbye: true, point: true }, 'cn')
  a.ok(n.items.slice(0, 3).some((c) => c.id === 'visit12'))
  a.ok(!plan(12, { check12: true }, 'cn').items.some((c) => c.id === 'visit12'))
  a.ok(!plan(11, { safeHome: true, walk: true }, 'cn').items.some((c) => c.id === 'walk'))
})

test('云端计划不携带排班和称谓，交接时仍在本机保留当天安排', () => {
  const ctx = buildContext(11, events, {}, today, current(), next())
  const remote = cloudContext(ctx)
  a.doesNotMatch(JSON.stringify(remote), /爸爸|奶奶|分钟|carer|minutes|temporary/)
  a.match(remote.play.scope, /画面/)
  a.equal(remote.current['爱模仿发音'], true)
  a.deepEqual(
    remote.allowed.now,
    ctx.now.map((t) => t.id),
  )
  a.deepEqual(
    remote.allowed.next,
    ctx.next.map((t) => t.id),
  )
  a.ok(!remote.allowed.now.includes('visit12'))
  a.ok(!remote.allowed.next.includes('prep12'))
  a.doesNotMatch(JSON.stringify(remote.history), /echo/)
  a.equal(remote.next.find((t) => t.id === 'visit12').fixed, true)
  a.match(ctx.play.scope, /爸爸陪玩，最多 6 分钟/)
  const c = parseChoice({ ...example, now: [{ id: 'echo', tip: '参考原文' }] }, current(), next())
  a.equal(applyChoice(current(), c, 'now').items.find((t) => t.id === 'echo').tip, undefined)
})
