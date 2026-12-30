import { memory } from './memory'
import { z } from 'zod'
import { Actions, Card, Entry, fold, labels, plan, carers } from './guide'

type Plan = ReturnType<typeof plan>
const phrase = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .refine(
    (v) =>
      /[一-龥]/.test(v) &&
      !/https?|www|[<>\[\]{}@\x00-\x1f0-9]|公分|厘米|分钟|小时|斤|克重|医生|维生素|生病|喂奶|发热|退烧|打针|诊断|疫苗|接种|处方|服用|毫升|毫克|药|治疗|确诊|发育迟缓|落后|达标|智商|必须|强迫|独自|独处|小零件|窒息|急救|医生说|剂量|早教班|添加剂|蜂蜜|坚果|吞咽|偏方|捂住|遮住宝宝|放进嘴|塞进|喂食|断奶|训练走路|摇晃|打骂/.test(
        v,
      ),
  )
const suggestions = z.array(z.object({ id: z.string().max(32), tip: z.string().max(100) }).strict()).max(3)
const schema = z.object({ now: suggestions, next: suggestions, play: phrase, handoff: phrase }).strict()
export type Choice = z.infer<typeof schema>
const eligible = (p: Plan) => p.items.filter((t) => !['floor', 'window'].includes(t.id))
function project(t: Card) {
  return {
    id: t.id,
    topic: t.title,
    scope: t.body,
    why: t.reason,
    sources: t.refs.map((r) => r.name),
    fixed: ['安全', '保健', '吃饭'].includes(t.kind),
  }
}
export function buildContext(
  month: number,
  entries: Entry[],
  actions: Actions,
  day: string,
  now: Plan,
  next: Plan,
) {
  if (now.alert || !now.play) throw Error('当前不适合模型生成')
  return {
    month,
    fields: labels,
    current: fold(entries, day),
    nextMonthFacts: fold(entries, 'future', day),
    memory: memory(entries, day),
    history: entries
      .filter((e) => e.day <= day)
      .sort((a, b) => a.day.localeCompare(b.day))
      .slice(-6)
      .map((e) => ({
        ...(e.month ? { month: e.month } : {}),
        ago: (Date.parse(day) - Date.parse(e.day)) / 86400000,
        changes: e.facts,
      })),
    hidden: Object.keys(actions).filter((k) => actions[k]?.hidden),
    completed: Object.keys(actions).filter((k) => actions[k]?.done),
    now: eligible(now).map(project),
    next: eligible(next).map(project),
    play: project(now.play),
  }
}
// Keep the family schedule in the local renderer. Sending it in several
// places caused today's details to appear in next month's generated text.
export function cloudContext(ctx: ReturnType<typeof buildContext>) {
  // Only recommendation candidates use machine IDs. Historical facts such as
  // wave and withdrawn observations must never look like selectable IDs.
  const observations = ({ carer, temporary, minutes, wakes, ...facts }: Entry['facts']) =>
    Object.fromEntries([
      ...Object.entries(facts).map(([key, value]) => [labels[key as keyof typeof labels], value]),
      ...(wakes ? [['夜醒次数', wakes]] : []),
    ])
  const { fields, memory: memo, ...rest } = ctx
  return {
    ...rest,
    memory: {
      days: memo.days,
      milestones: memo.milestones.map((m) => ({ ...m, key: fields[m.key] })),
      trends: memo.trends.map((t) => ({ ...t, key: fields[t.key] })),
    },
    allowed: { now: ctx.now.map((t) => t.id), next: ctx.next.map((t) => t.id) },
    current: observations(ctx.current),
    nextMonthFacts: observations(ctx.nextMonthFacts),
    history: ctx.history.map((e) => ({ ...e, changes: observations(e.changes) })),
    play: { topic: ctx.play.topic, scope: ctx.play.scope.split('。').slice(1).join('。') },
  }
}
export function parseChoice(raw: unknown, now: Plan, next: Plan) {
  const value = schema.parse(raw)
  if (now.alert || !now.play) throw Error('风险拦截')
  for (const [period, p] of [
    ['now', now],
    ['next', next],
  ] as const) {
    const options = eligible(p),
      chosen = value[period]
    if (
      (options.length && !chosen.length) ||
      new Set(chosen.map((t) => t.id)).size !== chosen.length ||
      chosen.some((c) => !options.some((t) => t.id === c.id))
    )
      throw Error('超出依据')
    // 不允许临时照护人的身份进入日后计划，或模型自行指定照护人。
    for (const suggestion of chosen) {
      const card = options.find((t) => t.id === suggestion.id)!
      if (['安全', '保健', '吃饭'].includes(card.kind)) suggestion.tip = '采用核验正文'
      else phrase.parse(suggestion.tip)
    }
    const texts = chosen.map((c) => c.tip)
    if (period === 'now') texts.push(value.play, value.handoff)
    if (!p.play?.title.includes('绘本') && texts.some((s) => /绘本|图画书/.test(s))) throw Error('未确认物品')
    if (texts.some((s) => carers.slice(0, -1).some((c) => c !== p.carer && s.includes(c))))
      throw Error('额外身份')
  }
  return value
}
export function applyChoice<T extends Plan>(p: T, c: Choice, period: 'now' | 'next') {
  if (p.alert) return p
  const order = c[period]
  function priority(t: Card) {
    if (['drawer', 'walk', 'stand', 'crawl'].includes(t.id)) return -10
    if (t.id.startsWith('visit')) return -5
    if (t.id === 'appetite') return -4
    if (t.basis === '家庭记录') return order.some((x) => x.id === t.id) ? -3 : -2
    if (t.id === 'prep12') return -1
    const at = order.findIndex((r) => r.id === t.id)
    return at < 0 ? 10 : at
  }
  const items = p.items
    .map((t) => {
      const match = order.find((r) => t.id === r.id)
      if (!match || /参考原文|采用核验正文/.test(match.tip) || ['安全', '保健', '吃饭'].includes(t.kind))
        return t
      return { ...t, tip: match.tip }
    })
    .sort((a, b) => priority(a) - priority(b))
  const play = p.play && period === 'now' ? { ...p.play, tip: c.play } : p.play
  return { ...p, items, play }
}
export const instructions = `你是小芽。根据提供的满月龄、家庭观察、近期变化、已完成事项和有来源的照护选项，给家长写本月与下月的不同计划。
严格输出 JSON 对象 {"now":[{"id":"候选id","tip":"具体情境里能直接做的一步"}],"next":[{"id":"候选id","tip":"下月提前准备的一步"}],"play":"一句能在游戏时直接对宝宝说的话","handoff":"给今天照护人的一句温和交接建议"}，不要其他字段。
每组优先选两项，没有候选才返回空数组。now 的 id 只能复制 allowed.now 中的值，next 的 id 只能复制 allowed.next 中的值。组内不重复，保留原大小写和数字。优先最新明确变化和未完成的儿保节点。fixed=true 的 tip 只写“参考原文”，其余 tip 用该项 scope 写具体动作，不加道具和情节。
current 是最新事实，history 和 memory 仅作变化线索。ago 是距今天数，milestones 仅是首次记录。recent 和 previous 是相邻两周，seen 是有观察的天数，yes 是其中明确出现的天数，缺失无含义。下月只看 nextMonthFacts 和 next。play 只依据给出的游戏。handoff 用“可以”开头，针对最新观察给出下一步，不编造宝宝刚做过什么。
所有文案直接写动作或对话，每句二十字以内。不写人名称谓、照护人、数字、时长、承诺、链接、来源。仅在明确有绘本时提绘本。禁止发育评价、诊断、医疗、处方、食谱和剂量。不解释夜醒、长牙或进餐变化的原因。`
