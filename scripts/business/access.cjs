const { request: r } = require('./check.cjs'),
  a = require('node:assert/strict')
const { vault, secret, digest, legacyDir } = require('../../dist/core/vault')
const fs = require('node:fs')
module.exports = async function () {
  const u = await require('./check.cjs').demo(),
    v = await require('./check.cjs').demo()
  const get = (op, args = {}, x = u) => r({ op, ...args }, x)
  a.equal(u.role, 'guardian')
  const demo = u.family.id
  const legacy = secret(),
    path = legacyDir + '/' + digest(legacy) + '.json'
  fs.mkdirSync(legacyDir, { recursive: true })
  fs.writeFileSync(path, JSON.stringify({ revision: 77, families: [u.family] }))
  a.equal(await get('migrate', { legacy }), 422)
  a.ok(fs.existsSync(path))
  Object.assign(u, await get('migrate', { legacy, confirm: true }))
  a.ok(!fs.existsSync(path))
  Object.assign(u, await get('create', { profile: { region: 'cn', months: 12, nickname: '松果' } }))
  const issue = (role) => get('invite', { role })
  const pass = await issue('carer'),
    carer = await r({ op: 'join', code: pass.code })
  a.equal(carer.role, 'carer')
  a.equal(await r({ op: 'join', code: pass.code }), 403)
  a.equal(await get('read', { id: demo }, carer), 403)
  for (const op of ['invite', 'devices', 'clear', 'profile', 'personalize', 'remove', 'revoke'])
    a.equal(await get(op, {}, carer), 403)
  a.equal(await get('read', { id: u.family.id }, v), 403)
  const stale = { ...u }
  Object.assign(carer, await get('save', { facts: { walk: true } }, carer))
  a.equal(carer.now.items[0].id, 'walk')
  a.equal(await get('save', { facts: { book: true } }, stale), 409)
  Object.assign(u, await get('read'))
  const brief = await r({ op: 'join', code: (await issue('brief')).code })
  a.equal(brief.role, 'brief')
  a.ok(!brief.family.entries && !brief.family.birth && !brief.now.facts.walk && !brief.next)
  a.equal(await get('action', { action: 'done', task: 'walk' }, brief), 403)
  const paused = await issue('brief')
  a.equal(await get('revoke', { device: paused.id }, v), 403)
  await get('revoke', { device: paused.id })
  a.equal(await r({ op: 'join', code: paused.code }), 403)
  const expired = await issue('guardian')
  vault().db.prepare('UPDATE access SET expires=0 WHERE id=?').run(expired.id)
  a.equal(await r({ op: 'join', code: expired.code }), 403)
  const guardian = await r({ op: 'join', code: (await issue('guardian')).code })
  a.equal(guardian.family.id, u.family.id)
  a.equal((await get('logout', {}, guardian)).loggedOut, true)
  a.equal(await get('read', {}, guardian), 403)
  const devices = (await get('devices')).devices
  for (const role of ['brief', 'carer']) {
    await get('revoke', { device: devices.find((x) => x.role === role).id })
    a.equal(await get('read', {}, role === 'carer' ? carer : brief), 403)
  }
  const access = vault().auth(u.cookie.split('=')[1])
  a.ok(
    !JSON.stringify(vault().db.prepare('select * from households where house=?').get(access.house)).includes(
      '松果',
    ),
  )
  for (let i = 0; i < 6; i++) a.ok(vault().reserve(access))
  a.equal(vault().reserve(access), undefined)
  a.ok((await get('clear')).cleared)
  a.ok((await get('clear', {}, v)).cleared)
  for (const t of ['access', 'usage', 'audit', 'households'])
    a.ok(
      !vault()
        .db.prepare('SELECT 1 FROM ' + t + ' WHERE house=?')
        .get(access.house),
    )
  console.log(
    'migration, grants, single-use, expiry, revocation, cross-household, conflict, quota, cascading erase OK',
  )
}
