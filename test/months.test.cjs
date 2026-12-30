const { test } = require('node:test')
const a = require('node:assert/strict')
const { monthly } = require('../dist/core/months')
const { extract, validate, sources } = require('../dist/core/guide')
const { memory } = require('../dist/core/memory')
const day = '2026-12-30'
const rows = (m, r = 'cn', d = day) => monthly(m, r, d)
test('月龄指南只用可核验的阶段资料，活动每月可切换', () => {
  let ideas = new Set()
  for (let i = 1; i <= 24; i++) {
    const items = rows(i)
    a.equal(items.length, 6)
    ideas.add(items[0].action)
    for (const item of items) {
      a.ok(item.refs.length)
      for (const s of item.refs) a.ok(s.url.startsWith('https://') && s.from <= i && s.to >= i && s.locator)
      for (const key of item.keys) validate({ [key]: true })
    }
  }
  a.equal(ideas.size, 24)
  for (const i of [0, 25, 11.5]) a.deepEqual(rows(i), [])
  a.deepEqual(rows(11, 'cn', '2027-04-01'), [])
  a.doesNotMatch(JSON.stringify(rows(18, 'other')), /百白破|500 mL|中国大陆/)
  a.match(rows(11)[3].title, /12–16/)
  a.match(rows(12)[3].title, /11–14/)
  a.match(rows(11)[4].title, /600/)
  a.match(rows(12)[4].title, /500/)
  a.match(rows(24)[4].title, /300–500/)
  a.match(rows(18)[5].action, /百白破/)
  a.doesNotMatch(rows(12)[5].action, /百白破/)
  const old = sources.milk.valid
  try {
    sources.milk.valid = false
    a.ok(!rows(11).some((x) => x.id === 'food'))
  } finally {
    sources.milk.valid = old
  }
})
test('区分扶走、独走、模仿和称呼家人，纠正后不再显示已学会', () => {
  for (const phrase of [
    '妈妈在拍手',
    '想让宝宝拍手',
    '教宝宝叫妈妈',
    '会走路吗？',
    '好像会拍手',
    '还在学走路',
    '咿呀发出妈妈的音',
  ]) {
    const f = extract(phrase)
    a.ok(!f.steps && !f.clap && !f.callParent)
  }
  const f = validate(extract('宝宝会拍手了，会叫妈妈了，能独立走几步'))
  a.deepEqual(f, { clap: true, callParent: true, steps: true })
  a.deepEqual(extract('还不会拍手，不能独立走路'), {
    clap: false,
    steps: false,
  })
  const events = [
    { day, month: 11, facts: f },
    { day, month: 11, facts: { steps: false } },
  ]
  a.deepEqual(
    memory(events, day)
      .milestones.map((x) => x.key)
      .sort(),
    ['callParent', 'clap'],
  )
})

test('已确认的观察会改变本月做法，不重复提醒已经完成的儿保', () => {
  const observed = { clap: true, walk: true, callParent: true, booked: true }
  const before = rows(11),
    after = monthly(11, 'cn', day, observed)
  for (const i of [0, 1, 2, 5]) a.notEqual(after[i].title, before[i].title)
  a.doesNotMatch(after[5].action, /联系社区/)
  const done = monthly(12, 'cn', day, { ...observed, check12: true })[5]
  a.deepEqual(done.keys, [])
  a.doesNotMatch(done.action, /体检/)
  a.match(done.action, /接种证/)
  a.deepEqual(monthly(11, 'cn', day, { clap: false, walk: false }), before)
})

test('分龄指南不展示失去可信链接的来源', () => {
  const old = sources.sleep.url
  try {
    sources.sleep.url = 'http://example.invalid'
    a.ok(!rows(11).some((x) => x.id === 'sleep'))
  } finally {
    sources.sleep.url = old
  }
})

const { groupActions, observedKeys } = require('../dist/core/months')
const { plan } = require('../dist/core/guide')
test('六行承接所有适用行动，状态和千问提示不丢失', () => {
  for (let m = 1; m <= 24; m++) {
    const guide = rows(m)
    for (const row of guide) {
      a.ok(row.reference && row.action)
      if (['move', 'hands', 'talk'].includes(row.id)) a.ok(row.keys.length)
    }
    for (const facts of [
      {},
      {
        clap: true,
        walk: true,
        drawer: true,
        point: true,
        echo: true,
        wave: true,
        appetite: true,
        find: true,
        goodbye: true,
      },
      { stand: true, selfFeed: true },
    ]) {
      const p = plan(
        m,
        facts,
        'cn',
        { window: { hidden: true }, floor: { done: true }, drawer: { until: '2026-12-31' } },
        sources,
        day,
      )
      const groups = groupActions(p)
      for (const state of ['items', 'hidden', 'finished', 'paused']) {
        const assigned = guide.flatMap((row) => groups[row.id][state])
        a.equal(assigned.length, p[state].length)
        for (const card of p[state]) a.ok(assigned.includes(card))
      }
    }
  }
  const p = plan(11, {}, 'cn', {}, sources, day)
  p.items.find((c) => c.id === 'byePrep').tip = '挥挥手，等回应。'
  const assigned = groupActions(p)
  a.ok(assigned.hands.items.some((c) => c.tip === '挥挥手，等回应。'))
  a.ok(assigned.health.items.some((c) => c.id === 'prep12'))
  a.ok(assigned.food.items.some((c) => c.id === 'mealSignals'))
  a.ok(assigned.move.items.some((c) => c.id === 'floor'))
})
test('区分会做的动作、正在观察的事实和家庭任务', () => {
  const facts = { clap: true, wave: false, stand: true, night: true, check12: true, callParent: true }
  const [move, hands, talk, sleep, food, health] = rows(12)
  a.deepEqual(observedKeys(move, facts), ['stand'])
  a.deepEqual(observedKeys(hands, facts), ['clap'])
  a.deepEqual(observedKeys(talk, facts), ['callParent'])
  a.deepEqual(observedKeys(sleep, facts), ['night'])
  a.deepEqual(observedKeys(health, facts), ['check12'])
  a.deepEqual(observedKeys(food, facts), [])
  a.deepEqual(observedKeys(hands, {}), [])
  a.deepEqual(observedKeys(rows(18)[1], facts), ['clap'])
})

test('未来只对照目标月龄的能力，拍手已记录时突出叠积木，回顾不套用未来记录', () => {
  const { guideRows } = require('../dist/core/months')
  const facts = { clap: true, wave: true, putIn: true, night: true, check12: true, walk: true }
  const read = (age, offset, f = facts) => guideRows(age, 'cn', day, f, offset)
  const hands = read(15, 4)[1]
  a.deepEqual(hands.known, ['clap'])
  a.match(hands.title, /叠/)
  a.doesNotMatch(hands.title + hands.action, /拍手/)
  a.deepEqual(
    read(15, 4).map((r) => r.known),
    [[], ['clap'], [], [], [], []],
  )
  a.deepEqual(read(11, 0)[1].known, ['clap', 'wave', 'putIn'])
  a.deepEqual(read(10, -1, {})[1].known, [])
  a.deepEqual(read(15, 4, { stack: true })[1].known, ['stack'])
  a.match(read(15, 4, { stack: true })[1].title, /拍手/)
  a.deepEqual(read(15, 4, { clap: true, stack: true })[1].known, ['clap', 'stack'])
  a.deepEqual(
    read(15, 4, {}).map((r) => r.title),
    rows(15).map((r) => r.title),
  )
})
test('待确认提示只提取同一主题的观察，保留明确的否和次数', () => {
  const { pendingFacts } = require('../dist/core/months')
  const f = { wave: false, night: true, wakes: '2', goodbye: true, drawer: true, book: true, minutes: 7 }
  a.deepEqual(pendingFacts('hands', f), { wave: false, goodbye: true })
  a.deepEqual(pendingFacts('sleep', f), { night: true, wakes: '2' })
  a.deepEqual(pendingFacts('talk', f), { book: true })
  a.deepEqual(pendingFacts('move', f), { drawer: true })
  a.deepEqual(pendingFacts('health', f), {})
})
test('满月至八月龄按节点切换，低月龄不显示旧周岁任务', () => {
  const { guideRows } = require('../dist/core/months')
  for (let m = 1; m <= 8; m++) {
    const items = guideRows(m, 'cn', day, { clap: true, walk: true, check12: true, callParent: true }, 0)
    a.equal(items.length, 6)
    a.ok(items.every((r) => !r.known.length))
    a.match(items[3].title, m < 4 ? /14–17/ : /12–16/)
    a.match(items[4].title, m < 6 ? /按需喂奶/ : /辅食/)
    a.doesNotMatch(JSON.stringify(items), /周岁儿保|600 mL|会拍手|开始扶走/)
    a.doesNotMatch(JSON.stringify(rows(m, 'other')), /中国大陆|满月体检/)
  }
  a.match(rows(8)[0].detail, /提前了解 9/)
  a.equal(rows(1, 'cn', '2027-04-01').length, 0)
})
test('小月龄记录区分发声和模仿，保留明确否定，排除疑问和成人操作', () => {
  a.deepEqual(extract('宝宝喜欢看人脸，开始咿呀发声了'), { face: true, coo: true })
  a.deepEqual(extract('宝宝趴着能抬头，还不会翻身'), { headUp: true, roll: false })
  a.deepEqual(extract('宝宝会自己翻身，能握住玩具'), { roll: true, grip: true })
  a.deepEqual(extract('妈妈张开小手，宝宝能握住玩具吗？'), {})
  a.equal(memory([{ day, month: 1, facts: { face: true } }], day).milestones[0].key, 'face')
})
