const fs = require('node:fs')
const file = '.runtime/phone.enabled'
if (process.argv[2] === 'on') {
  fs.mkdirSync('.runtime', { recursive: true, mode: 0o700 })
  const network = require('../dist/core/phone').chooseNetwork()
  if (!network) throw Error('请先接入家庭 Wi-Fi')
  fs.writeFileSync(file, network.address, { mode: 0o600 })
  console.log('已允许小芽在家庭私网上提供手机入口。运行中的服务会自动读取此设置。')
} else if (process.argv[2] === 'off') {
  if (fs.existsSync(file)) fs.unlinkSync(file)
  console.log('已关闭手机入口，电脑端仍可使用。')
} else throw Error('请指定 on 或 off')
