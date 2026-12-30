const { FamilyProvider } = require('../dist/core/provider')
module.exports = {
  ai: { access: () => null, llm: { default: 'family', models: { family: { use: FamilyProvider } } } },
}
