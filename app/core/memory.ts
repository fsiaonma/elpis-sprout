import { infantLabels } from './infancy'
import { Entry, fold, labels } from './guide'

const elapsed = (day: string, prior: string) => Math.floor((Date.parse(day) - Date.parse(prior)) / 86400000)
const recurring = ['night', 'appetite', 'teeth', 'goodbye', 'selfFeed', 'find'] as const
const skills = [
  ...(Object.keys(infantLabels) as (keyof typeof infantLabels)[]),
  'sit',
  'transfer',
  'nameResponse',
  'putIn',
  'stack',
  'words',
  'independent',
  'dress',
  'imitate',
  'instruction',
  'run',
  'kick',
  'twoWords',
  'bothHands',
  'crawl',
  'stand',
  'walk',
  'point',
  'wave',
  'echo',
  'steps',
  'clap',
  'callParent',
  'check12',
] as const

// Recompute from confirmed events. No second copy of memories can outlive a correction.
export function memory(entries: Entry[], day: string) {
  const events = entries.filter((e) => e.day <= day).sort((a, b) => a.day.localeCompare(b.day))
  const active = fold(events, day)
  const milestones = skills
    .flatMap((key) => {
      if (!active[key]) return []
      const lastNo = events.map((e) => e.facts[key]).lastIndexOf(false)
      const first = events.slice(lastNo + 1).find((e) => e.facts[key])
      return first ? [{ key, ago: elapsed(day, first.day) }] : []
    })
    .sort((a, b) => b.ago - a.ago)
  const trends = recurring
    .flatMap((key) => {
      const days = new Map<number, boolean>()
      for (const e of events) {
        const ago = elapsed(day, e.day),
          value = e.facts[key]
        if (value !== undefined && ago < 14) days.set(ago, value)
      }
      if (!days.size) return []
      const count = (lo: number) => {
        const rows = [...days].filter(([d]) => d >= lo && d < lo + 7)
        return { seen: rows.length, yes: rows.filter(([, yes]) => yes).length }
      }
      const [ago, value] = [...days].at(-1)!
      return [{ key, ago, value, recent: count(0), previous: count(7) }]
    })
    .sort((a, b) => a.ago - b.ago)
  const days = new Set(events.map((e) => e.day)).size
  return { days, milestones, trends }
}
export function observations(entries: Entry[], day: string) {
  const memo = memory(entries, day)
  const origins = Object.entries(fold(entries, day))
    .flatMap(([k, value]) => {
      const key = k as keyof typeof labels
      if (!labels[key] && k !== 'carer') return []
      const last = entries
        .map((e, index) => ({ ...e, index }))
        .filter(
          (e) =>
            e.day <= day && e.facts[key] === value && (k !== 'carer' || !e.facts.temporary || e.day === day),
        )
        .sort((a, b) => a.day.localeCompare(b.day))
        .at(-1)
      return last ? [{ key, index: last.index, day: last.day }] : []
    })
    .sort((a, b) => b.day.localeCompare(a.day))
  return { ...memo, origins }
}
