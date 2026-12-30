import type { AgentDefinition } from '@fsiaonma/elpis'
export default {
  name: 'sprout',
  skills: ['family-plan'],
  tools: [],
  prompt: '仅用 family-plan 校对本次记录并生成有依据的家庭计划，不作诊断。',
} satisfies AgentDefinition
