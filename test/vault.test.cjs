const { test } = require('node:test'),
  a = require('node:assert/strict'),
  fs = require('node:fs')
const { Vault } = require('../dist/core/vault')
test('原子回滚、备份恢复、轮换后仍能读旧备份、撤销中断在途写入', () => {
  const dir = fs.mkdtempSync('.test-drill-'),
    keys = dir + '/keys'
  const v = new Vault(dir, keys)
  const body = { revision: 5, families: [{ nickname: '合成苹果' }] },
    token = v.create(body),
    user = v.auth(token)
  a.throws(() =>
    v.transaction(() => {
      v.db.prepare('delete from households').run()
      throw Error('模拟写入中断')
    }),
  )
  a.deepEqual(v.read(user), body)
  fs.mkdirSync(dir + '/restore')
  v.db.exec("VACUUM INTO '" + dir + "/restore/sprout.sqlite'")
  const backup = fs.readFileSync(dir + '/restore/sprout.sqlite')
  a.ok(!backup.includes(token) && !backup.includes('合成苹果'))
  v.rotate()
  a.deepEqual(v.read(user), body)
  v.revoke(user, user.id)
  a.equal(v.commit(user, body, 'save'), false)
  v.erase(user)
  v.db.close()
  const restored = new Vault(dir + '/restore', keys)
  a.deepEqual(restored.read(restored.auth(token)), body)
  restored.db.prepare('UPDATE households SET rev=9').run()
  a.throws(() => restored.read(user))
  restored.db.close()
  fs.rmSync(dir, { recursive: true })
})
test('按家庭预留模型预算并结算，错误和限额隔离', () => {
  const dir = fs.mkdtempSync('.test-drill-'),
    v = new Vault(dir, dir + '/keys')
  process.env.SPROUT_AI_BUDGET_USD = '0.01'
  const a1 = v.auth(v.create({ revision: 0 })),
    a2 = v.auth(v.create({ revision: 0 }))
  const id = v.reserve(a1)
  a.ok(id)
  a.equal(v.reserve(a1), undefined)
  a.ok(v.reserve(a2))
  v.settle(a1, id, 830, 450, true)
  a.equal(v.db.prepare("select latency from usage where result='ok'").get().latency, 830)
  a.equal(v.reserve(a1), undefined)
  delete process.env.SPROUT_AI_BUDGET_USD
  v.db.close()
  fs.rmSync(dir, { recursive: true })
})
