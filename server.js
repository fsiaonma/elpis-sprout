process.env.PORT ||= '8044'
if (!/^[1-9][0-9]{0,4}$/.test(process.env.PORT) || Number(process.env.PORT) > 65535) throw Error('无效端口')
process.env.IP = '127.0.0.1'
process.env._ENV = 'production'
process.umask(0o077)
require('@fsiaonma/elpis')
  .serverStart({ name: '小芽 · 月龄指南', homePage: '/view/sprout' })
  .then(() => {
    const fs = require('node:fs')
    fs.mkdirSync('.runtime', { recursive: true })
    if (process.env.SPROUT_TEST !== '1' && !process.env.SPROUT_HTTPS_ORIGIN) {
      const { startPhone, chooseNetwork } = require('./dist/core/phone')
      let current,
        starting = false,
        failed = false,
        lastChange = 0
      const sync = async () => {
        if (starting) return
        let enabled = false
        try {
          const file = '.runtime/phone.enabled'
          const change = fs.statSync(file).mtimeMs
          if (change !== lastChange) {
            lastChange = change
            failed = false
          }
          enabled = fs.readFileSync(file, 'utf8').trim() === chooseNetwork()?.address
        } catch {}
        if (current && current.address()?.address !== chooseNetwork()?.address) enabled = false
        if (!enabled) {
          failed = false
          if (current) {
            current.close()
            current.closeAllConnections()
            current = undefined
          }
        } else if (!current && !failed) {
          starting = true
          try {
            current = await startPhone()
            console.log('小芽家庭 Wi-Fi 入口已就绪', current.address().port)
          } catch (e) {
            failed = true
            console.warn('手机共享未启动，请检查私网、证书或端口', e.code || 'network')
          } finally {
            starting = false
          }
        }
      }
      sync()
      setInterval(sync, 2000).unref()
    }
    fs.writeFileSync('.runtime/' + process.env.PORT + '.pid', String(process.pid))
  })
