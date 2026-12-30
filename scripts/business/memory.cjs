const { request: r } = require('./check.cjs'),
  a = require('node:assert/strict')
module.exports = async function () {
  const u = await r({ op: 'init' })
  const call = (op, args = {}) => r({ op, ...args }, u)
  const run = async (op, args = {}) => {
    const x = await call(op, args)
    a.ok(x.family, op + ' ' + x)
    Object.assign(u, x)
  }
  const before = (n) => new Date(Date.parse(u.today) - n * 86400000).toISOString().slice(0, 10)
  try {
    a.ok(u.needsProfile && !u.now && !u.family)
    a.equal(await call('save', { facts: { walk: true } }), 403)
    a.equal(await call('create', { profile: { region: 'cn' } }), 400)
    const stale = require('node:crypto').randomUUID()
    const first = { id: stale, profile: { months: 11, region: 'cn' } }
    a.equal(await call('read', { id: stale }), 403)
    a.equal(await call('create', { ...first, revision: 0 }), 409)
    await run('create', first)
    a.notEqual(u.family.id, stale)
    a.equal(await call('create', first), 403)
    a.equal(await call('save', { id: stale, facts: { wave: true } }), 403)
    a.equal(u.choices.length, 1)
    a.equal(u.memory.days, 0)
    const id = u.family.id
    await run('save', { observed: before(45), facts: { crawl: true }, note: '合成私有细节甲' })
    a.equal(u.family.entries[0].month, 0)
    await run('save', { observed: before(2), facts: { appetite: true, night: true, wakes: '2–3' } })
    await run('save', { facts: { appetite: false, walk: true } })
    await run('save', { observed: before(1), facts: { appetite: true, carer: '爷爷', temporary: true } })
    a.equal(u.now.facts.appetite, false)
    a.ok(!u.now.facts.carer)
    a.equal(u.memory.days, 4)
    a.equal(u.memory.milestones[0].ago, 45)
    a.equal(await call('save', { observed: before(-1), facts: { night: true } }), 400)
    a.equal(await call('save', { observed: before(91), facts: { night: true } }), 400)
    const pass = await call('invite', { role: 'carer' }),
      c = await r({ op: 'join', code: pass.code })
    a.ok(!c.memory && !c.family.entries.length && !JSON.stringify(c).includes('合成私有细节甲'))
    a.equal(await r({ op: 'save', facts: { night: true }, note: '照护人写私有细节' }, c), 403)
    a.equal(await r({ op: 'save', observed: before(2), facts: { night: true } }, c), 400)
    await run('remove', { index: 2 })
    a.ok(u.now.items.some((t) => t.id === 'appetite'))
    await run('create', { profile: { region: 'cn', months: 11 } })
    a.equal(u.memory.days, 0)
    a.deepEqual(u.now.facts, {})
    await run('read', { id })
    a.equal(u.memory.days, 3)
    await run('save', { index: 1, facts: { night: false } })
    a.ok(!u.now.facts.wakes)
    a.equal(u.memory.trends.find((t) => t.key === 'night').recent.yes, 0)
    console.log('Empty start, long memory, backdating, correction, deletion, isolation and scope OK')
  } finally {
    await call('clear')
  }
}
