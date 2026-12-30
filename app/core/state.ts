import { age, fold, plan, type Entry, type Actions } from './guide'

export type PlanFamily = {
  birth?: string
  months?: number
  demo: boolean
  entries: Entry[]
  region: string
  actions: Actions
}

export function state(f: PlanFamily, day: string, offset = 0) {
  const current = f.birth ? age(f.birth, day) : { m: f.months!, days: f.demo ? 23 : undefined }
  const facts = fold(f.entries, offset ? 'future' : day, day)
  const result = plan(current.m + offset, facts, f.region, f.actions, undefined, day)
  if (offset) {
    result.items.push(...result.paused)
    result.paused = []
  }
  return {
    current,
    facts,
    ...result,
  }
}
