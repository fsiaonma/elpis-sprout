import { checkGrowth } from '../core/growth'
import { parseChoice } from '../core/personal'
import { readFileSync } from 'node:fs'
import type { SkillDefinition } from '@fsiaonma/elpis'
import { validate, fold, plan, delta, Entry, Actions } from '../core/guide'
export interface ProjectionInput {
  month: number
  day: string
  region: string
  entries: Entry[]
  actions: Actions
  facts: unknown
}
export function preview(s: ProjectionInput) {
  const facts = validate(s.facts)
  const run = (events: Entry[]) => plan(s.month, fold(events, s.day), s.region, s.actions, undefined, s.day)
  const after = run([...s.entries, { month: s.month, day: s.day, facts }])
  return { facts, changes: delta(run(s.entries), after), alert: after.alert }
}
export default {
  name: 'family-plan',
  description: '仅通过授权上下文预览变化并校验本家庭的分龄建议',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  capability: {
    definition: JSON.parse(readFileSync('elpis.capabilities.json', 'utf8'))[0],
    revision: 'sprout-v7',
  },
  async execute(input, ctx) {
    const allowed = ctx.context?.authorizedPreview
    if (typeof allowed !== 'function' || ctx.agentName !== 'sprout' || !input || Object.keys(input).length)
      throw Error('拒绝访问')
    allowed(preview, parseChoice, checkGrowth)
    return { checked: true }
  },
} satisfies SkillDefinition
