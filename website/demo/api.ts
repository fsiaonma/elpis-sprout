// Public build only. No credentials, persistent storage, network or server imports.
import { age, delta, extract, validate, type Facts } from '../../app/core/guide'
import { state, type PlanFamily } from '../../app/core/state'
import { growthInput, planFacts, renderGrowth, type Growth } from '../../app/core/growth'
import { observations } from '../../app/core/memory'
import { guideRows, isSkill } from '../../app/core/months'
import records from '../replay.json'

type Family = PlanFamily & { id: string; nickname?: string; targets: number[]; day: string }
const families: Family[] = []
const scene = new URLSearchParams(location.search).get('story')
export const preview = scene === '3' ? 15 : undefined
const keys = ['walk', 'echo', 'point', 'point'] as const
const today = () => new Date().toLocaleDateString('sv-SE')
let revision = 0

export function parseObservation(text: string): Facts {
  const facts = extract(text)
  if (/^(今天)?伸出手，指了指奶瓶[。！]?$/.test(text)) return { ...facts, point: true }
  if (
    /\b(choking|unresponsive|seizure|fever|breathing difficulties|difficulty breathing|stopped breathing)\b/i.test(
      text,
    )
  )
    return { ...facts, risk: true }
  if (
    /[一-龥]/.test(text) ||
    /\b(no|not|never|cannot|hasn.t|can.t|didn.t|doesn.t|maybe|might|will|yet)\b|\?/.test(text.toLowerCase())
  )
    return facts
  const matches = {
    walk: /cruis(e|es|ing)|along the sofa|walk.*holding/i,
    echo: /copied me|imitat.*sound/i,
    point: /\bpoint(s|ed|ing)?\b/i,
    clap: /\bclap(s|ped|ping)?\b/i,
    wave: /\bwav(e|es|ed|ing)\b/i,
    callParent: /\b(mama|dada|mommy|daddy)\b/i,
    stack: /stack.*blocks/i,
    steps: /steps.*(alone|independent)/i,
    crawl: /\bcrawl(s|ed|ing)?\b/i,
    roll: /roll.*over/i,
    smile: /smil.*back/i,
    sit: /sit.*(alone|unsupported)/i,
  }
  for (const [k, re] of Object.entries(matches)) if (re.test(text)) Object.assign(facts, { [k]: true })
  return facts
}

function create(demo: boolean, day: string) {
  const f: Family = {
    id: 'demo-' + families.length,
    region: 'cn',
    demo,
    months: demo ? 11 : undefined,
    entries: [],
    actions: {},
    targets: [],
    day,
  }
  families.push(f)
  return f
}

function sample(day: string) {
  const f = create(true, day)
  if (scene && /^[0-3]$/.test(scene)) {
    f.entries.push({
      day,
      month: 11,
      facts: { [keys[Number(scene)]]: true },
      source: 'manual',
      by: 'guardian',
    })
    f.targets = preview ? [11, preview] : [11]
  }
  return f
}

// Reuse the real plan context and evidence resolver. A recording is applicable
// only to the age and positive observation that produced it.
function generate(f: Family, day: string, target: number) {
  const { current, facts } = state(f, day)
  const context = growthInput(f.entries, current.m, target, f.region, day)
  const rows = guideRows(target, f.region, day, facts, target - current.m)
  const result: Growth = { focus: 'move', move: null, hands: null, talk: null, play: '' }
  let newest = -1
  let model = '分龄示例'
  for (const row of rows) {
    const id = row.id
    if (!isSkill(id)) continue
    const relevant = context.prompt[id].facts
    const basis = relevant.slice().sort((a, b) => a.ago - b.ago || last(b.key) - last(a.key))[0]?.key ?? 'age'
    function last(key: string) {
      return f.entries.findLastIndex((e) => Object.hasOwn(e.facts, key.replace(/^no_/, '')))
    }
    const index = keys.findIndex((k, i) => current.m === 11 && target === (i === 3 ? 15 : 11) && basis === k)
    const clip = records[index]
    result[id] = clip
      ? { ...clip, basis }
      : { goal: row.title, action: row.action, observe: row.reference, basis }
    if (last(basis) > newest) {
      newest = last(basis)
      result.focus = id
      model = clip ? '千问示例' : '分龄示例'
    }
  }
  return { ...renderGrowth(result, context), day, model }
}

const ok = (data: unknown) => ({ success: true, data: structuredClone(data) })
const invalid = () => ({ success: false, response: { status: 400 } })
export default async function demoRequest({ data: request }: { data: Record<string, any> }) {
  const b = JSON.parse(JSON.stringify(request))
  const { op } = b
  const day = today()
  if (op === 'clear') {
    families.length = 0
    return ok({})
  }
  if (op === 'analyze')
    return ok({ facts: parseObservation(b.text), usedAI: false, simulation: b.mode === 'ai' })
  let family = families.find((f) => f.id === b.id)
  if (op === 'init' || op === 'example') {
    if (op === 'init' && !(scene && /^[0-3]$/.test(scene))) return ok({ needsProfile: true })
    family = sample(day)
  }
  if (op === 'create' || op === 'profile') {
    const p = b.profile
    const month = p.birth ? age(p.birth, day).m : p.months
    if (!Number.isInteger(month) || month < 1 || month > 24) return invalid()
    if (op === 'create') {
      if (families.filter((f) => !f.demo).length >= 7) return invalid()
      family = create(false, day)
    }
    if (!family) return invalid()
    Object.assign(family, { months: p.months, birth: p.birth, region: p.region, nickname: p.nickname })
  }
  if (!family) return invalid()
  const f = family
  const before = state(f, day)
  if (f.day !== day || ['profile', 'save', 'remove', 'action', 'forgetAI'].includes(op)) f.targets = []
  f.day = day
  if (op === 'save') {
    const facts = validate(b.facts)
    const date = b.observed || day
    if (
      date > day ||
      Date.parse(day) - Date.parse(date) > 90 * 86400000 ||
      (!Object.keys(facts).length && !b.note)
    )
      return invalid()
    const change = { facts, note: b.note, source: b.source, by: 'guardian' as const }
    if (b.index != null) Object.assign(f.entries[b.index], change)
    else
      f.entries.push({
        ...change,
        day: date,
        month: date === day ? before.current.m : f.birth ? age(f.birth, date).m : 0,
      })
  } else if (op === 'remove') f.entries.splice(b.index, 1)
  else if (op === 'action') {
    if (
      ![...before.items, ...before.finished, ...before.hidden, ...before.paused].some((c) => c.id === b.task)
    )
      return invalid()
    const a = (f.actions[b.task] ??= {})
    if (b.action === 'done') {
      a.done = !a.done
      a.doneDay = a.done ? day : undefined
      delete a.until
    }
    if (b.action === 'hide') {
      a.hidden = !a.hidden
      delete a.until
    }
    if (b.action === 'assign') a.owner = b.owner
    if (b.action === 'pause')
      a.until =
        a.until && a.until > day ? undefined : new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10)
  } else if (op === 'personalize') {
    const target = b.targetMonth ?? before.current.m
    if (!b.consent || before.alert || target < before.current.m || target > 24) return invalid()
    if (!f.targets.includes(target)) f.targets.push(target)
  } else if (!['init', 'example', 'read', 'resume', 'create', 'profile', 'forgetAI'].includes(op))
    return invalid()
  const now = state(f, day)
  const plans: Record<number, ReturnType<typeof generate>> = {}
  for (const target of f.targets) {
    try {
      plans[target] = generate(f, day, target)
    } catch {
      if (op === 'personalize') return { success: false, response: { status: 422 } }
    }
  }
  const active = plans[now.current.m]
  if (op !== 'read') revision++
  return ok({
    role: 'guardian',
    device: 'demo',
    sharing: false,
    expires: Number.MAX_SAFE_INTEGER,
    revision,
    today: day,
    family: f,
    choices: families.map(({ id, demo, nickname }) => ({ id, demo, nickname })),
    now,
    next: state(f, day, 1),
    memory: observations(f.entries, day),
    planFacts: planFacts(now.facts, now.current.m),
    model: 'demo',
    provider: 'demo',
    local: null,
    plans,
    ai: active ? { model: active.model, handoff: active[active.focus]!.action } : null,
    changes: delta(before, now),
  })
}
