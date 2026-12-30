import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, createCipheriv, createDecipheriv, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
export const testing = process.env.SPROUT_TEST === '1'
export const root = testing ? '.test-data' : 'data'
export const legacyDir = testing ? root + '/legacy' : root + '/families'
export const digest = (v: string) => createHash('sha256').update(v).digest('hex')
export const secret = () => randomBytes(32).toString('hex')
const minute = 60000,
  day = minute * 1440
export type Role = 'guardian' | 'carer' | 'brief'
export type Access = { house: string; role: Role; scope: string; expires: number; id: string }
type Keys = { current: string; keys: Record<string, string> }
export class Vault {
  db: DatabaseSync
  private ring: Keys
  private keyFile: string
  constructor(dir = root, keyDir = testing ? '.test-data/keys' : '.runtime/private') {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    mkdirSync(keyDir, { recursive: true, mode: 0o700 })
    this.keyFile = keyDir + '/keys.json'
    if (!existsSync(this.keyFile)) {
      if (existsSync(dir + '/sprout.sqlite')) throw Error('请恢复资料密钥')
      const current = randomUUID()
      writeFileSync(this.keyFile, JSON.stringify({ current, keys: { [current]: secret() } }), {
        mode: 0o600,
        flag: 'wx',
      })
    }
    this.ring = JSON.parse(readFileSync(this.keyFile, 'utf8'))
    this.db = new DatabaseSync(dir + '/sprout.sqlite')
    this.db.exec(`
 PRAGMA foreign_keys=ON;PRAGMA secure_delete=ON; PRAGMA busy_timeout=2500;
 CREATE TABLE IF NOT EXISTS households(house TEXT PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS access(id TEXT PRIMARY KEY, hash TEXT UNIQUE, house TEXT REFERENCES households ON DELETE CASCADE, scope TEXT, role TEXT, pending INTEGER, expires INTEGER);
 CREATE INDEX IF NOT EXISTS by_house ON access(house);
 CREATE TABLE IF NOT EXISTS audit(house TEXT REFERENCES households ON DELETE CASCADE, event TEXT, stamp INTEGER);
 CREATE TABLE IF NOT EXISTS usage(house TEXT REFERENCES households ON DELETE CASCADE, stamp INTEGER, amount INTEGER, latency INTEGER, result TEXT);
 CREATE INDEX IF NOT EXISTS recent ON usage(house,stamp);
 `)
  }
  transaction<T>(fn: () => T) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const out = fn()
      this.db.exec('COMMIT')
      return out
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
  private seal(house: string, rev: number, body: unknown) {
    const v = this.ring.current,
      iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', Buffer.from(this.ring.keys[v], 'hex'), iv)
    cipher.setAAD(Buffer.from(house + ':' + rev))
    return (
      v +
      '.' +
      Buffer.concat([iv, cipher.update(JSON.stringify(body)), cipher.final(), cipher.getAuthTag()]).toString(
        'base64',
      )
    )
  }
  private open(house: string, rev: number, body: string) {
    const [v, raw] = body.split('.'),
      data = Buffer.from(raw, 'base64')
    const d = createDecipheriv('aes-256-gcm', Buffer.from(this.ring.keys[v], 'hex'), data.subarray(0, 12))
    d.setAAD(Buffer.from(house + ':' + rev))
    d.setAuthTag(data.subarray(-16))
    return JSON.parse(Buffer.concat([d.update(data.subarray(12, -16)), d.final()]).toString())
  }
  rotate() {
    const v = randomUUID()
    this.ring.keys[v] = secret()
    this.ring.current = v
    writeFileSync(this.keyFile + '.next', JSON.stringify(this.ring), { mode: 0o600 })
    renameSync(this.keyFile + '.next', this.keyFile)
    this.transaction(() => {
      for (const { house, rev, body } of this.db.prepare('SELECT * FROM households').all() as any[])
        this.db
          .prepare('UPDATE households SET body=? WHERE house=?')
          .run(this.seal(house, rev, this.open(house, rev, body)), house)
    })
  }
  audit(house: string, event: string) {
    this.db.prepare('INSERT INTO audit VALUES(?,?,?)').run(house, event, Date.now())
    this.db.prepare('DELETE FROM audit WHERE stamp<?').run(Date.now() - day * 30)
  }
  private issue(house: string, scope: string, role: Role, pending: boolean, recovery = false) {
    const code = secret(),
      id = randomUUID(),
      expires =
        Date.now() +
        (recovery
          ? 365 * day
          : pending
            ? 10 * minute
            : role === 'brief'
              ? 30 * minute
              : role === 'carer'
                ? 7 * day
                : 90 * day)
    this.db
      .prepare('INSERT INTO access VALUES(?,?,?,?,?,?,?)')
      .run(id, digest(code), house, scope, role, +pending, expires)
    return { id, expires, code, role }
  }
  create(body: { revision: number }) {
    const house = randomUUID()
    return this.transaction(() => {
      this.db
        .prepare('INSERT INTO households VALUES(?,?,?)')
        .run(house, body.revision, this.seal(house, body.revision, body))
      this.audit(house, 'create')
      return this.issue(house, '', 'guardian', false).code
    })
  }
  auth(token: string, pending = false) {
    return this.db
      .prepare('SELECT id,scope,house,role,expires FROM access WHERE hash=? AND pending=? AND expires>?')
      .get(digest(token), +pending, Date.now()) as Access | undefined
  }
  read<T>(a: Access): T {
    const row = this.db.prepare('SELECT rev,body FROM households WHERE house=?').get(a.house)!
    return this.open(a.house, Number(row.rev), String(row.body))
  }
  current(token: string, rev: number) {
    return !!this.db
      .prepare(
        'SELECT 1 FROM access JOIN households USING(house) WHERE hash=? AND pending=0 AND expires>? AND rev=?',
      )
      .get(digest(token), Date.now(), rev)
  }
  commit(a: Access, body: { revision: number }, event: string) {
    return this.transaction(() => {
      const next = body.revision + 1
      const changed = this.db
        .prepare(
          'UPDATE households SET body=?,rev=? WHERE house=? AND rev=? AND EXISTS(SELECT 1 FROM access WHERE house=? AND id=? AND pending=0 AND expires>?)',
        )
        .run(
          this.seal(a.house, next, { ...body, revision: next }),
          next,
          a.house,
          body.revision,
          a.house,
          a.id,
          Date.now(),
        ).changes
      if (changed) {
        body.revision = next
        this.audit(a.house, event)
      }
      return !!changed
    })
  }
  invite(a: Access, scope: string, role: Role, recovery = false, pairing = false) {
    if (a.role !== 'guardian') throw Error()
    return this.transaction(() => {
      if (this.devices(a).length >= 16) throw Error()
      if (recovery && role !== 'guardian') throw Error()
      this.audit(a.house, recovery ? 'recovery' : 'invite-' + role)
      const invite = this.issue(a.house, role === 'guardian' && !pairing ? '' : scope, role, true, recovery)
      if (pairing)
        this.db.prepare('UPDATE access SET expires=? WHERE id=?').run(Date.now() + 30000, invite.id)
      return invite
    })
  }
  join(code: string) {
    return this.transaction(() => {
      const a = this.auth(code, true)
      if (!a) return
      this.db.prepare('DELETE FROM access WHERE id=?').run(a.id)
      this.audit(a.house, 'join-' + a.role)
      return {
        session: this.issue(a.house, a.role === 'guardian' ? '' : a.scope, a.role, false).code,
        scope: a.scope,
      }
    })
  }
  devices(a: Access) {
    if (a.role !== 'guardian') throw Error()
    return this.db
      .prepare(
        'SELECT id,role,scope,expires,pending FROM access WHERE house=? AND expires>? ORDER BY rowid DESC',
      )
      .all(a.house, Date.now())
      .map((r) => ({ ...r, self: r.id === a.id }))
  }
  revoke(a: Access, id: string) {
    if (a.id !== id && a.role !== 'guardian') return false
    return this.transaction(() => {
      if (!this.db.prepare('DELETE FROM access WHERE house=? AND id=?').run(a.house, id).changes) return false
      this.audit(a.house, a.id === id ? 'logout' : 'revoke')
      return true
    })
  }
  erase(a: Access) {
    if (a.role !== 'guardian') throw Error()
    this.db.prepare('DELETE FROM households WHERE house=?').run(a.house)
  }
  reserve(a: Access) {
    if (a.role !== 'guardian') return
    return this.transaction(() => {
      const now = Date.now()
      this.db.prepare('DELETE FROM usage WHERE stamp<?').run(now - 30 * day)
      const { total, recent } = this.db
        .prepare('SELECT sum(amount) total,sum(stamp>?) recent FROM usage WHERE house=? AND stamp>?')
        .get(now - minute, a.house, now - day)!
      // 预留微美元，按保守上界结算。兼容模型需要单独核价。
      const limit = Number(process.env.SPROUT_AI_BUDGET_USD || '0.25') * 1e6
      if (!Number.isFinite(limit) || Number(total) + 10000 > limit || Number(recent) >= 6) return
      return this.db.prepare("INSERT INTO usage VALUES(?,?,10000,0,'pending')").run(a.house, now)
        .lastInsertRowid
    })
  }
  settle(a: Access, id: number | bigint, ms: number, amount: number, success: boolean) {
    this.db
      .prepare('UPDATE usage SET amount=?,latency=?,result=? WHERE rowid=? AND result=? AND house=?')
      .run(amount, ms, success ? 'ok' : 'fallback', id, 'pending', a.house)
  }
}
let instance: Vault
export const vault = () => (instance ??= new Vault())
