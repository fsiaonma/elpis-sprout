const { readFileSync, realpathSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const port = process.env.PORT || '8044'
if (!/^\d{1,5}$/.test(port)) throw Error('无效端口')
const pid = readFileSync('.runtime/' + port + '.pid', 'utf8').trim()
if (!/^\d+$/.test(pid)) throw Error('无效进程号')
const cwd = execFileSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], {
  encoding: 'utf8',
}).split('\n')
const listening = execFileSync('lsof', ['-nP', '-a', '-p', pid, '-iTCP:' + port, '-sTCP:LISTEN', '-t'], {
  encoding: 'utf8',
}).trim()
const cmd = execFileSync('ps', ['-p', pid, '-o', 'command='], {
  encoding: 'utf8',
}).trim()
if (!cwd.includes('n' + realpathSync('.')) || listening !== pid || !cmd.endsWith(' server.js'))
  throw Error('未确认小芽服务，未停止任何进程')
process.kill(Number(pid), 'SIGTERM')
console.log('已请求停止本项目服务', port)
