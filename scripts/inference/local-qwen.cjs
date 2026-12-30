// Native model runs inside the family service. Fresh context on every invocation.
const path = require('node:path')
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const file = path.resolve('.runtime/models/Qwen3-0.6B-Q8_0.gguf')
let engine,
  active = false,
  idle
async function load() {
  const hash = createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
  if (hash.digest('hex') !== '9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031')
    throw Error('模型文件校验失败')
  const lib = await import('node-llama-cpp')
  const llama = await lib.getLlama({ build: 'never', logLevel: lib.LlamaLogLevel.disabled })
  const model = await llama.loadModel({ modelPath: file })
  return { lib, llama, model }
}
module.exports = async function infer(prompt, properties) {
  if (active) throw Error('家庭模型忙')
  active = true
  clearTimeout(idle)
  let context
  try {
    const { lib, llama, model } = await (engine ||= load().catch((e) => {
      engine = undefined
      throw e
    }))
    context = await model.createContext({ contextSize: 4096, sequences: 1 })
    const q = new lib.LlamaCompletion({ contextSequence: context.getSequence() })
    const grammar = await llama.createGrammarForJsonSchema({ type: 'object', properties })
    const input = lib.LlamaText([
      new lib.SpecialTokensText('<|im_start|>user\n'),
      prompt,
      new lib.SpecialTokensText('<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n'),
    ])
    const raw = await q.generateCompletion(input, {
      grammar,
      temperature: 0,
      maxTokens: 240,
      signal: AbortSignal.timeout(18000),
    })
    return grammar.parse(raw)
  } finally {
    try {
      await context?.dispose()
    } finally {
      active = false
      idle = setTimeout(async () => {
        const previous = engine
        engine = undefined
        const e = await previous
        if (e) await e.model.dispose()
      }, 600000)
      idle.unref()
    }
  }
}
