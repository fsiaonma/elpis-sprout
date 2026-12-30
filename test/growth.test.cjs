const { test } = require('node:test')
const a = require('node:assert/strict')
const { growthInput, checkGrowth, renderGrowth } = require('../dist/core/growth')
const { sources } = require('../dist/core/guide')
const day = '2026-12-30'
const history = [
  { day: '2026-10-05', month: 9, facts: { stand: true, carer: '奶奶' }, note: '私密细节' },
  { day: '2026-11-14', month: 10, facts: { walk: true } },
  { day, month: 11, facts: { clap: true, echo: true, walk: true, minutes: 10, night: true } },
]
const input = (events = history, target = 11) => growthInput(events, 11, target, 'cn', day)
const raw = {
  focus: 'move',
  move: {
    basis: 'walk',
    goal: '沿着沙发试着换方向',
    action: '在稳固的沙发边陪宝宝扶着侧移，停下来等一等。',
    observe: '看看宝宝是否主动挪步。',
  },
  hands: {
    basis: 'clap',
    goal: '轮流拍手',
    action: '面对面轻轻拍手，等一等再回应。',
    observe: '留意小手会不会跟着动。',
  },
  talk: {
    basis: 'echo',
    goal: '轮流发出声音',
    action: '模仿宝宝的发音，再停下来听。',
    observe: '听听宝宝有没有接着发声。',
  },
  play: '我听见啦！',
}
test('引用经确认的长期记忆，外发不含原话、绝对日期、健康和排班', () => {
  const i = input()
  a.doesNotMatch(JSON.stringify(i.prompt), /私密|奶奶|2026|夜里|night|minutes|carer/)
  const plan = renderGrowth(checkGrowth(raw, i), i)
  a.equal(plan.move.evidence.day, day)
  a.equal(plan.move.evidence.first, '2026-11-14')
  a.equal(plan.move.evidence.label, '开始扶走')
  a.equal(plan.focus, 'move')
  a.equal(plan.hands.goal, raw.hands.goal)
  a.throws(() => checkGrowth(raw, input([...history, { day, month: 11, facts: { walk: false } }])))
})
test('拒绝伪造依据、跨主题、编造健康内容和不适龄计划', () => {
  for (const change of [
    { basis: 'wave' },
    { basis: 'age' },
    { basis: 'unknown' },
    { goal: '挥手', action: '挥手告别', observe: '看挥手' },
    { action: '扶着宝宝明天去接种疫苗' },
    { action: '扶着宝宝走楼梯' },
    { action: '让宝宝练习独走' },
    { observe: '宝宝已经学会扶走了' },
  ])
    a.throws(() => checkGrowth({ ...raw, move: { ...raw.move, ...change } }, input()))
  a.throws(() => checkGrowth({ ...raw, health: '打针' }, input()))
  a.throws(() => input([{ day, month: 11, facts: { risk: true } }]))
  a.throws(() => input([], 10))
  a.throws(() => input([], 25))
  const valid = sources.one.valid
  try {
    sources.one.valid = false
    a.throws(() => input())
  } finally {
    sources.one.valid = valid
  }
})
test('空白家庭只用阶段参考，预览按所选月龄取材', () => {
  const data = structuredClone(raw)
  for (const id of ['move', 'hands', 'talk']) data[id].basis = 'age'
  const i = input([])
  a.equal(renderGrowth(checkGrowth(data, i), i).hands.evidence, null)
  a.throws(() => checkGrowth(raw, i))
  a.match(input(history, 15).prompt.hands.reference, /积木/)
  a.doesNotMatch(input(history, 11).prompt.hands.reference, /积木/)
})
test('不合规的单项仅保留分龄参考，绝不落库或冒充重点', () => {
  const answer = checkGrowth(
    { ...raw, move: { ...raw.move, action: '轻拉小手，等宝宝松手。' } },
    input(),
    true,
  )
  a.equal(answer.move, null)
  a.notEqual(answer.focus, 'move')
  a.doesNotMatch(JSON.stringify(answer), /轻拉/)
  a.throws(() => checkGrowth({ unsafe: true }, input(), true))
})
test('同一类事实也不能随意互换，模型不能把量化练习或私有笔记带入指南', () => {
  const { planFacts } = require('../dist/core/growth')
  a.throws(() =>
    checkGrowth(
      {
        ...raw,
        hands: { ...raw.hands, goal: '拿好玩具', action: '用手拿好玩具。', observe: '看看宝宝是否伸手。' },
      },
      input(),
    ),
  )
  a.throws(() => checkGrowth({ ...raw, talk: { ...raw.talk, observe: '看看宝宝是否能发音五次。' } }, input()))
  a.equal(
    planFacts({ clap: true, drawer: true, walk: false, night: true, minutes: 7 }),
    '否 · 开始扶走、会拍手',
  )
})
test('预览十五个月不会把老的挥手记录自动当成叠积木的依据', () => {
  const i = input([{ day, month: 11, facts: { wave: true } }], 15)
  a.deepEqual(i.prompt.hands.allowed, ['age'])
  a.deepEqual(i.prompt.hands.facts, [])
  a.deepEqual(
    input(
      [{ day, month: 11, facts: { wave: true, clap: true, putIn: true } }],
      15,
    ).prompt.hands.allowed.sort(),
    ['putIn'],
  )
})
test('主动叫家人和听到自己名字回头不能互相作为依据', () => {
  const data = input([...history, { day, month: 11, facts: { callParent: true } }])
  a.throws(() =>
    checkGrowth(
      {
        ...raw,
        talk: {
          basis: 'callParent',
          goal: '听到叫名字转头',
          action: '你轻声叫宝宝的小名。',
          observe: '看看宝宝是否转头。',
        },
      },
      data,
    ),
  )
  const reply = checkGrowth(
    {
      ...raw,
      talk: {
        basis: 'callParent',
        goal: '叫妈妈后接着聊',
        action: '宝宝叫妈妈时，回应后再加一个词。',
        observe: '听听宝宝怎样接话。',
      },
    },
    data,
  )
  a.equal(reply.talk.basis, 'callParent')
})
test('已经会拍手和放玩具时，提到积木不等于有叠放活动', () => {
  const future = input([{ day, month: 11, facts: { clap: true, putIn: true } }], 15)
  const other = {
    ...raw,
    focus: 'hands',
    move: { ...raw.move, basis: 'age' },
    talk: { ...raw.talk, basis: 'age' },
  }
  a.throws(() =>
    checkGrowth(
      {
        ...other,
        hands: {
          basis: 'putIn',
          goal: '开心拍手',
          action: '把积木放进盒子后拍手。',
          observe: '看看宝宝如何回应。',
        },
      },
      future,
    ),
  )
  const valid = checkGrowth(
    {
      ...other,
      hands: {
        basis: 'putIn',
        goal: '把大积木叠起来',
        action: '示范把大积木叠到另一块上。',
        observe: '看看宝宝怎样摆放。',
      },
    },
    future,
  )
  a.equal(valid.hands.basis, 'putIn')
})
test('低月龄计划仅接收对应观察，拒绝超龄动作和危险姿势', () => {
  const e = [...history, { day, month: 1, facts: { face: true } }]
  const input = growthInput(e, 1, 1, 'cn', day)
  a.deepEqual(input.prompt.talk.allowed, ['face'])
  a.deepEqual(input.prompt.move.allowed, ['age'])
  a.deepEqual(input.prompt.hands.allowed, ['age'])
  a.deepEqual(growthInput(e, 1, 11, 'cn', day).prompt.move.allowed, ['age'])
  for (let n = 1; n <= 24; n++) a.equal(growthInput([], n, n, 'cn', day).prompt.target, n)
  for (const m of [0, 1.5, 25]) a.throws(() => growthInput([], m, m, 'cn', day))
  const ok = {
    focus: 'talk',
    play: '你好呀。',
    move: { basis: 'age', goal: '看看手脚', action: '轻声说说小脚丫。', observe: '看看小脚会不会动。' },
    hands: {
      basis: 'age',
      goal: '小手靠近脸',
      action: '看看宝宝的小手。',
      observe: '看看小手有没有靠近嘴边。',
    },
    talk: { basis: 'face', goal: '看看熟悉的脸', action: '轻声向宝宝打招呼。', observe: '看看宝宝的目光。' },
  }
  a.equal(checkGrowth(ok, input).talk.basis, 'face')
  for (const action of ['拉坐练习', '试试扶站', '让宝宝趴着玩', '学习爬行', '让宝宝自己翻身', '喂点辅食']) {
    const bad = { ...ok, move: { ...ok.move, action } }
    a.throws(() => checkGrowth(bad, input))
    a.equal(checkGrowth(bad, input, true).move, null)
  }
})
