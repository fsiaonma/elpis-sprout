const { Vault } = require('../dist/core/vault'),
  fs = require('node:fs')
process.umask(0o077)
const cmd = process.argv[2]
if (!fs.existsSync('data/sprout.sqlite')) throw Error('尚无本机资料库')
const v = new Vault()
try {
  if (cmd === 'backup') {
    fs.mkdirSync('data/backup', { recursive: true })
    const path = 'data/backup/sprout-' + Date.now() + '.sqlite'
    v.db.exec("VACUUM INTO '" + path + "'")
    console.log('完成加密快照', path, '密钥请单独托管。')
  } else if (cmd === 'restore-check') {
    const file = process.argv[3]
    if (!/^data\/backup\/sprout-\d+\.sqlite$/.test(file)) throw Error('请指定项目内备份文件')
    const dir = fs.mkdtempSync('data/check-')
    fs.copyFileSync(file, dir + '/sprout.sqlite')
    const restored = new Vault(dir)
    try {
      if (restored.db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
        throw Error('完整性异常')
      for (const { house } of restored.db.prepare('SELECT house FROM households').all())
        restored.read({ house })
      console.log('隔离恢复和解密校验通过，未覆盖在线库')
    } finally {
      restored.db.close()
      fs.rmSync(dir, { recursive: true })
    }
  } else if (cmd === 'rotate') {
    for (const pid of fs.readdirSync('.runtime').filter((x) => /^\d+\.pid$/.test(x))) {
      try {
        process.kill(Number(fs.readFileSync('.runtime/' + pid, 'utf8')), 0)
      } catch (e) {
        if (e.code === 'ESRCH') continue
        throw e
      }
      throw Error('请先停止服务再轮换')
    }
    v.rotate()
    console.log('轮换完成。请单独备份更新后的密钥环。')
  } else if (cmd === 'status') {
    console.log(
      v.db
        .prepare(
          "SELECT count(*) calls,round(avg(latency)) averageMs,sum(result='fallback') fallbacks, sum(result='pending') pending,round(sum(amount)/1000000.0,5) estimatedUSD FROM usage WHERE stamp>?",
        )
        .get(Date.now() - 86400000),
    )
  } else throw Error('未知操作')
} finally {
  v.db.close()
}
