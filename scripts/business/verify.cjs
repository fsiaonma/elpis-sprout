// Isolated loopback process, no developer .env or running service required.
process.env.SPROUT_TEST = '1'
process.env.PORT = process.env.SPROUT_VERIFY_PORT || '9044'
process.env.IP = '127.0.0.1'
process.env._ENV = 'production'
if (!process.argv.includes('--live')) process.env.SPROUT_AI_DISABLED = '1'
if (process.argv.includes('--live-browser') && !process.argv.includes('--live'))
  throw Error('需明确启用真实模型')
process.umask(0o077)
async function run() {
  const app = await require('@fsiaonma/elpis').serverStart({
    name: 'Sprout verification',
    homePage: '/view/sprout',
  })
  try {
    if (process.argv.includes('--live') && process.argv.includes('--actual'))
      return await require('./actual.cjs')()
    if (process.argv.includes('--flow')) return await require('./flow.cjs')()
    if (process.argv.includes('--guide')) return await require('./guide.cjs')()
    if (process.argv.includes('--routing')) return await require('./routing.cjs')()
    if (process.argv.includes('--first-profile')) return await require('./first-profile.cjs')()
    if (process.argv.includes('--local')) return await require('./local.cjs')()
    if (process.argv.includes('--live')) process.env.SPROUT_LOCAL_DISABLED = '1'
    if (process.argv.includes('--infant')) return await require('./infant.cjs')()
    if (process.argv.includes('--live') && process.argv.includes('--month-preview'))
      return await require('./month-preview.cjs')()
    if (process.argv.includes('--phone')) return await require('./phone.cjs')()
    if (process.argv.includes('--https')) return await require('./https.cjs')()
    await require(
      process.argv.includes('--live-browser')
        ? './live-browser.cjs'
        : process.argv.includes('--browser')
          ? '../browser.cjs'
          : process.argv.includes('--live')
            ? './live.cjs'
            : './check.cjs',
    )()
    if (process.argv.includes('--browser')) {
      await require('./daily.cjs')()
      await require('./first-profile.cjs')()
      await require('./infant.cjs')()
      await require('./guide.cjs')()
      await require('./flow.cjs')()
    }
    if (!process.argv.some((x) => x.startsWith('--'))) {
      await require('./access.cjs')()
      await require('./memory.cjs')()
    }
  } finally {
    await app.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
