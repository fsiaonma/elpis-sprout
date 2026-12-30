const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { spawnSync } = require('node:child_process')
const path = require('node:path')
test('百炼新格式只在北京接口验证成功后保存，拒绝时不替换，不输出凭证', () => {
  fs.mkdirSync('.test-data', { recursive: true })
  const cwd = fs.mkdtempSync('.test-data/bailian-')
  const script = path.resolve('scripts/bailian.cjs')
  const file = path.join(cwd, '.runtime/private/bailian.key')
  const run = (input, status) => {
    const child = spawnSync(
      process.execPath,
      [
        '-e',
        `
 global.fetch=async (url,options)=>{
   if(url!=='https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'||options.redirect!=='error')process.exit(11)
   return Response.json({model:'qwen-plus',choices:[{message:{content:'{"month":12}'}}]},{status:${status}})
 }
 require(${JSON.stringify(script)})`,
        '--',
        '--save',
      ],
      { cwd, input, encoding: 'utf8', env: {} },
    )
    assert.ok(!(child.stdout + child.stderr).includes(input))
    return child.status
  }
  try {
    const initial = 'sk-simulated.old_token-123'
    assert.equal(run(initial, 200), 0)
    assert.equal(fs.readFileSync(file, 'utf8'), initial)
    assert.equal(fs.statSync(file).mode & 0o777, 0o600)
    assert.equal(run('sk-other.credential-000', 401), 1)
    assert.equal(run('sk-aaa_no_newline\nbbb', 200), 1)
    assert.equal(fs.readFileSync(file, 'utf8'), initial)
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true })
  }
})
