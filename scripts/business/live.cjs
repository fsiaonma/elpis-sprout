const assert = require('node:assert/strict')
const { request } = require('./check.cjs')
const fs = require('node:fs')
module.exports = async function () {
  const a = await require('./check.cjs').demo()
  const report = []
  try {
    assert.equal(a.provider, 'qwen-plus')
    assert.equal(await request({ op: 'personalize' }, a), 422)
    async function invoke(op, params = {}) {
      const r = await request({ op, ...params }, a)
      if (typeof r === 'number') throw Error(op + ' HTTP ' + r)
      if (r.family) Object.assign(a, r)
      return r
    }
    const prior = new Date(Date.parse(a.today) - 47 * 86400000).toISOString().slice(0, 10)
    await invoke('save', { facts: { walk: true }, observed: prior })
    await invoke('save', { facts: { book: true, carer: '外婆', wave: true } })
    const ans = await invoke('analyze', {
      mode: 'ai',
      consent: true,
      host: a.model,
      text: '这几天我跟小家伙说汪汪，他就照着发音。我一出门他就掉眼泪，今儿换爸爸陪七分钟。',
    })
    assert.equal(ans.model, 'qwen-plus')
    assert.ok(
      ans.usedAI &&
        ans.facts.echo &&
        ans.facts.goodbye &&
        ans.facts.carer === '爸爸' &&
        ans.facts.minutes === 7,
    )
    await invoke('save', { facts: ans.facts })
    for (const turn of [1, 2]) {
      if (turn === 2)
        await invoke('save', {
          facts: {
            goodbye: false,
            echo: false,
            point: true,
            carer: '爷爷',
            temporary: true,
            minutes: 3,
            book: false,
          },
        })
      await invoke('personalize', { consent: true, host: a.model })
      assert.ok(a.ai && a.now.play.tip)
      const primary = a.plans[11]
      assert.equal(primary.move.evidence.day, prior)
      assert.equal(primary.move.evidence.key, 'walk')
      assert.equal(a.ai.handoff, primary[primary.focus].action)
      assert.ok(primary.talk.evidence)
      if (turn === 2) assert.notEqual(primary.talk.action, report[0].plan.talk.action)
      assert.deepEqual((await request({ op: 'read' }, a)).plans, a.plans)
      assert.equal(a.ai.model, 'qwen-plus')
      assert.ok(!a.ai.fallback)
      assert.equal(a.now.facts.carer, turn === 1 ? '爸爸' : '爷爷')
      assert.equal(a.next.facts.carer, '外婆')
      assert.ok(a.now.items.every((t) => t.refs.length))
      assert.equal(
        a.now.items.some((t) => t.id === 'goodbye'),
        turn === 1,
      )
      assert.deepEqual((await request({ op: 'read' }, a)).ai, a.ai)
      report.push({
        model: a.ai.model,
        turn,
        plan: primary,
        age: a.now.current,
        observed: a.now.facts,
        now: a.now.items.slice(0, 3).map(({ id, tip }) => ({ id, tip })),
        next: a.next.items.slice(0, 3).map(({ id, tip }) => ({ id, tip })),
        play: a.now.play.tip,
        handoff: a.ai.handoff,
      })
    }
    assert.notEqual(report[0].handoff, report[1].handoff)
    const saved = a.plans[11]
    await invoke('personalize', { consent: true, host: a.model, targetMonth: 15 })
    assert.deepEqual(a.plans[11], saved)
    const preview = a.plans[15]
    assert.ok(preview[preview.focus].evidence)
    assert.notEqual(preview.hands?.evidence?.key, 'wave')
    assert.ok(['move', 'hands', 'talk'].some((id) => preview[id] && preview[id].goal !== saved[id]?.goal))
    assert.deepEqual((await request({ op: 'read' }, a)).plans, a.plans)
    report.push({ preview: a.plans[15] })
    await invoke('remove', { index: 3 })
    assert.deepEqual(a.plans, {})
    assert.equal(a.ai, null)
    fs.writeFileSync('evidence/qwen-cloud-synthetic.json', JSON.stringify(report, null, 2))
    console.log('Live extraction, grounded personalization, history, refresh, invalidation OK')
  } finally {
    await request({ op: 'clear' }, a)
  }
}
