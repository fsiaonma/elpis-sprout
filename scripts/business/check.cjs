const assert = require('node:assert/strict')
const fs = require('node:fs')
const md5 = require('md5')
const host = 'http://127.0.0.1:' + (process.env.PORT || 8044)
const key = fs
  .readFileSync('node_modules/@fsiaonma/elpis/app/pages/common/curl.js', 'utf8')
  .match(/const signKey = '([^']+)'/)[1]
async function request(data, account = {}, route = '/api/sprout') {
  const st = String(Date.now())
  const response = await fetch(host + route, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: account.cookie || '',
      s_t: st,
      s_sign: md5(key + '_' + st),
    },
    body: JSON.stringify({ id: account.family?.id, revision: account.revision, ...data }),
  })
  const json = await response.json()
  if (json.success && response.headers.has('set-cookie')) {
    const value = response.headers.get('set-cookie')
    assert.match(value, /HttpOnly/i)
    assert.match(value, /SameSite=Strict/i)
    json.data.cookie = value.split(';')[0]
  }
  return json.success ? json.data : response.status
}
async function demo() {
  const account = await request({ op: 'init' })
  assert.equal(account.family, null)
  assert.equal(account.now, undefined)
  assert.deepEqual(account.choices, [])
  return Object.assign(account, await request({ op: 'example' }, account))
}
async function verify() {
  const a = await demo(),
    b = await demo()
  try {
    assert.equal(a.now.current.days, 23)
    assert.equal(await request({ op: 'read', id: a.family.id }, b), 403)
    assert.equal(await request({ op: 'save', facts: { walk: true }, id: b.family.id }, a), 403)
    assert.equal(await request({ op: 'analyze', mode: 'ai', text: '测试' }, a), 422)
    assert.equal(await request({ op: 'personalize', consent: false }, a), 422)
    assert.equal(await request({ op: 'personalize', consent: true, host: 'foreign.invalid' }, a), 422)
    assert.equal(await request({ op: 'personalize', id: a.family.id, consent: true }, b), 403)
    const marker = '合成测试橘子82734'
    const one = await request(
      { op: 'analyze', text: marker + '最近开始扶着沙发走，爱翻抽屉，白天奶奶带，今天在家只有十分钟' },
      a,
    )
    assert.equal(one.facts?.carer, '奶奶', 'Agent preview ' + JSON.stringify(one))
    Object.assign(a, await request({ op: 'save', facts: one.facts }, a))
    assert.equal(a.now.items[0].id, 'drawer')
    assert.equal(a.now.items[1].id, 'walk')
    assert.ok(a.now.items[1].refs.length)
    const two = await request({ op: 'analyze', text: '抽屉已装锁，今天由爸爸带，只有五分钟' }, a)
    Object.assign(a, await request({ op: 'save', facts: two.facts }, a))
    assert.ok(a.now.facts.walk)
    assert.equal(a.now.facts.minutes, 5)
    assert.match(a.now.play.body, /爸爸/)
    assert.ok(!a.now.items.some((x) => x.id === 'drawer'))
    assert.equal(a.next.facts.carer, '奶奶')
    assert.ok(!(await request({ op: 'read' }, b)).now.facts.walk)
    assert.equal(await request({ op: 'save', facts: { walk: 'true' } }, b), 400)
    assert.equal(await request({ op: 'save', facts: { walk: true }, revision: 1 }, a), 409)
    assert.equal(
      typeof (await request({ agent: 'sprout', input: 'preview' }, a, '/api/ai/agent/run')),
      'number',
    )
    for (const dir of ['.test-data', 'logs', '.elpis']) {
      if (!fs.existsSync(dir)) continue
      for (const file of fs.readdirSync(dir, { recursive: true })) {
        const p = dir + '/' + file
        if (fs.statSync(p).isFile()) assert.ok(!fs.readFileSync(p).includes(marker), p)
      }
    }
    console.log('Agent → Skill, plan, references, validation, ID isolation, revision, consent, privacy OK')
  } finally {
    for (const account of [a, b]) {
      assert.ok((await request({ op: 'clear' }, account)).cleared)
      assert.equal(await request({ op: 'read' }, account), 403)
    }
  }
  console.log('clear OK')
}
module.exports = verify
if (require.main === module)
  verify().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
module.exports.request = request
module.exports.demo = demo
