const { request } = require('./check.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
module.exports = async () => {
  const u = await require('./check.cjs').demo()
  try {
    assert.equal(u.provider, 'qwen-plus')
    assert.equal(u.model, 'dashscope.aliyuncs.com')
    const send = (op, params = {}) =>
      request({ op, mode: 'ai', host: u.model, consent: true, fallback: 'local', ...params }, u)
    const response = await send('analyze', {
      text: '今天宝宝自己拍手，会挥手再见了。看到妈妈回来会叫妈妈，外婆带十分钟。',
    })
    assert.ok(response.usedAI && response.facts.wave && response.facts.carer === '外婆')
    assert.ok(response.facts.clap && response.facts.callParent && !response.facts.steps)
    Object.assign(u, await request({ op: 'save', facts: response.facts, source: 'ai' }, u))
    // Match the UI. A rejected cloud extraction stays on device through confirmation.
    Object.assign(u, await send('personalize', response.fallback ? { host: 'local' } : {}))
    assert.ok(u.ai && u.now.play.tip)
    const persisted = await request({ op: 'resume', example: true }, u)
    assert.deepEqual(persisted.ai, u.ai)
    assert.ok(persisted.now.facts.clap && persisted.now.facts.callParent)
    assert.ok(persisted.memory.milestones.some((x) => x.key === 'clap'))
    const record = {
      time: new Date().toISOString(),
      configured: u.provider,
      extraction: response.model,
      plan: u.ai.model,
      failedStatus: response.fallback || u.ai.fallback || null,
      cloudVerified:
        response.model === 'qwen-plus' && u.ai.model === 'qwen-plus' && !response.fallback && !u.ai.fallback,
    }
    fs.writeFileSync('evidence/actual-routing.json', JSON.stringify(record, null, 2))
    console.log(record)
    if (!record.cloudVerified) console.log('Local failover only. Cloud acceptance NOT passed.')
  } finally {
    await request({ op: 'clear' }, u)
  }
}
