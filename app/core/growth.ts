import { z } from 'zod'
import { extract, fold, labels, type Entry } from './guide'
import { observations } from './memory'
import { infantKeys } from './infancy'
import { monthly } from './months'

const topics = ['move', 'hands', 'talk'] as const
type Area = (typeof topics)[number]
type Key = keyof typeof labels
// The model can cite only a current observation in its own area. Dates, labels,
// source links and the polarity of facts are always resolved by the server.
const keys: Record<Area, Key[]> = {
  move: ['sit', 'crawl', 'stand', 'walk', 'steps', 'independent', 'run', 'kick'],
  hands: ['transfer', 'clap', 'putIn', 'stack', 'wave', 'dress', 'imitate', 'bothHands', 'find'],
  talk: [
    'echo',
    'nameResponse',
    'callParent',
    'point',
    'words',
    'twoWords',
    'instruction',
    'book',
    'goodbye',
  ],
}
function stageKeys(m: number, area: Area): Key[] {
  return m < 9 ? infantKeys(m, area) : keys[area]
}
export function planFacts(active: ReturnType<typeof fold>, m = 9) {
  return topics
    .flatMap((id) =>
      stageKeys(m, id)
        .filter((key) => active[key] !== undefined)
        .map((key) => (active[key] ? labels[key] : '否 · ' + labels[key])),
    )
    .join('、')
}
const anchors: Record<Area, RegExp> = {
  move: /手脚|手臂|四肢|脚|伸展|抬头|头部|脑袋|翻|坐|爬|站|转身|移动|挪|扶|步|走|跑|踢|侧移|重心|够取/,
  hands: /手|掌|放入|放进|装进|拿|积木|叠|搭|抓|递|盒|盖|穿|擦|挥|拍|模仿|玩具|藏|敲/,
  talk: /笑|脸|注视|目光|对视|听|说|叫|声|音|回应|对话|名字|称呼|指|问|词|短句|读|再见|告别|语|讲|回应|回答|接话|咿呀|模仿/,
}
const connection: Partial<Record<Key, RegExp>> = {
  limbs: /手脚|四肢|脚|腿|伸展|手臂/,
  nearFace: /手|拳/,
  face: /脸|看|注视|对视|目光/,
  headUp: /头|脑袋/,
  openHands: /手|指|拳/,
  smile: /笑/,
  steadyHead: /头|脑袋/,
  grip: /握|抓/,
  coo: /咿|呀|声|音/,
  roll: /翻/,
  reach: /够|伸手|拿/,
  turns: /声|音|轮流/,
  leanSit: /坐|撑/,
  walk: /挪|移|步|走|转向|换方向|转身|重心/,
  stand: /站|扶|起身|直立|挪|移步/,
  steps: /步|走|移动|转向/,
  clap: /拍|掌|节奏/,
  wave: /挥|招手|摆手|问好|招呼|告别|再见|拜拜/,
  putIn: /盒|放|取|拿|装|收|积木|容器/,
  stack: /叠|搭|积木|摞/,
  echo: /音|声|模仿|重复|轮流|接话|咿呀/,
  callParent: /称呼|叫人|爸|妈|叫你|喊你|叫家人|喊家人|称谓/,
  point: /指|选|要哪|想要/,
  book: /绘本|书|图|画面|翻页|读/,
  goodbye: /挥|再见|拜拜|告别|离开|分开|出门|回来/,
}
const line = z
  .string()
  .trim()
  .min(2)
  .max(72)
  .overwrite((text) =>
    text
      .replace(/\bma\b/gi, '嘛')
      .replace(/\bba\b/gi, '巴')
      .replace(/\bda\b/gi, '哒')
      .replace(/(挪|移|走|迈)[一二三四五六七八九十两]+步/g, '$1一小段')
      .replace(/(挥|拍|叫|说|试|听|做)第二次/g, '$1一次')
      .replace(/[‘’“”]/g, (s) => (s === '‘' || s === '“' ? '“' : '”')),
  )
  .regex(/^[\p{Script=Han}，。、“”‘’！？：；…—～ ]+$/u)
  .refine(
    (s) =>
      !extract(s).risk &&
      !/服用|药|医生|剂量|营养|辅食|进食|牛奶|奶量|喂|睡|疫苗|接种|预防针|保健|儿保|毫升|治疗|诊断|病|发育|落后|达标|正常|异常|迟缓|必须|强迫|强制|训练|每天至少|分钟|小时|楼梯|学步车|高处|公分|厘米|米处|秒|[二三四五六七八九十两几多]+次|[三四五六七八九十]+步|转个圈|转圈|托起|牵拉|托住|扶住宝宝|拉起宝宝|轻拉|松手|放手走|脱手|搀扶|牵着|牵手|拉手|拉住|拽|抱起|推着|推宝宝|扳|摆弄|攀登|攀高|拉着宝宝|扶其|髋部|关节|吹气|摇晃宝宝|攀爬|跳下|拉拽|硬拉|松开双手|小物件|小零件|玻璃|弹珠|硬币|纽扣|绳子|塑料袋|独处|独自|离开视线|蒙住|捂住|遮住宝宝|放进嘴|吞|已经|宝宝已|你说过|你记录|还不会|肯定会|昨天|上周|一直都|应该会|必定|爸爸带|妈妈带|奶奶|爷爷|外婆|外公/.test(
        s.replace(/\s/g, ''),
      ),
  )
const section = z
  .object({ basis: z.string().max(24), goal: line.max(26), action: line, observe: line.max(42) })
  .strict()
const schema = z
  .object({
    focus: z.enum(topics),
    move: section.nullable(),
    hands: section.nullable(),
    talk: section.nullable(),
    play: line.max(32),
  })
  .strict()
const envelope = z
  .object({
    focus: z.enum(topics),
    move: z.unknown(),
    hands: z.unknown(),
    talk: z.unknown(),
    play: line.max(32),
  })
  .strict()
export type Growth = z.infer<typeof schema>
export type StoredGrowth = { day: string; month: number; model: string; version: string; result: Growth }
const days = (day: string, prior: string) => Math.round((Date.parse(day) - Date.parse(prior)) / 86400000)
const agoDay = (day: string, ago: number) =>
  new Date(Date.parse(day) - ago * 86400000).toISOString().slice(0, 10)
export function growthInput(events: Entry[], current: number, target: number, region: string, day: string) {
  if (
    !Number.isInteger(target) ||
    !Number.isInteger(current) ||
    current < 1 ||
    target < current ||
    target > 24
  )
    throw Error('月龄超出范围')
  if (fold(events, day).risk) throw Error('暂停计划')
  const applicable = events.filter((e) => !e.month || e.month <= current)
  const active = fold(applicable, day)
  const history = observations(applicable, day)
  const rows = monthly(target, region, day)
  function area(id: Area) {
    const row = rows.find((r) => r.id === id)
    if (!row?.refs.length) throw Error('缺少分龄依据')
    const facts = history.origins
      .filter((x) => stageKeys(target, id).includes(x.key as Key))
      // Keep the precursor of stacking, but do not prescribe waving again at 15 months.
      .filter(
        (x) => id !== 'hands' || target < 15 || target >= 18 || ['clap', 'putIn', 'stack'].includes(x.key),
      )
      .map((o) => {
        const key = o.key as Key
        const first = history.milestones.find((x) => x.key === key)
        const trend = history.trends.find((x) => x.key === key)
        return {
          key: active[key] ? key : 'no_' + key,
          label: labels[key],
          value: active[key],
          ago: days(day, o.day),
          firstAgo: first?.ago,
          ...(trend ? { recent: trend.recent, previous: trend.previous } : {}),
        }
      })
    const extend: Partial<Record<Key, string>> = {
      walk:
        target < 15
          ? '已经扶走，跳过学站和起步。设计沿稳固家具侧移、停下来或转向的互动。不让宝宝转圈。'
          : '在平坦空地陪伴，等待宝宝自主移动。不要牵手或要求脱手。',
      stand: '站稳后，在旁观察宝宝是否愿意向侧面移动。',
      steps: '可以在平地走向身边家人，不设距离。',
      clap: '已经拍手，设计宝宝发起、大人跟随的轮流游戏。',
      wave: '已经挥手，从单向挥手延伸到轮流回应，或换一个新场景。',
      putIn: '已经会放进盒子，可以换成轮流放和拿，或用大积木一起叠。',
      callParent: '宝宝主动叫爸爸或妈妈。由宝宝先叫家人，然后大人回应并加一个生活词。不要写大人叫宝宝名字。',
      echo: '跟着宝宝模仿声音，等待宝宝带头，轮流接话。',
      point: '指物时接上物品名字，让宝宝选择或回应。',
    }
    const buildOn = stageKeys(target, id)
      .filter((k) => facts.some((f) => f.key === k) && extend[k])
      .map((k) => extend[k])
    if (target < 9)
      buildOn.push(
        '仅在宝宝清醒、成人在旁时观察自然反应，围绕本组参考写家长看、听或轻声回应的场景。不要安排姿势、身体接触或练习，不写站立、行走、说词和拍手。' +
          (target < 7 ? '不提坐姿。' : '仅在已经可以坐着玩时观察。'),
      )
    if (id === 'hands' && target >= 11 && target < 15 && !buildOn.length)
      buildOn.push('围绕挥手告别、拍手互动或放进盒子设计，不使用其他道具。')
    if (id === 'hands' && target >= 15 && target < 18)
      buildOn.push('重点是大积木叠放或开心时主动拍手，不要求次数。')
    if (target >= 15 && target < 18 && id === 'hands' && active.clap && !active.stack) {
      buildOn.splice(
        0,
        buildOn.length,
        '宝宝会拍手，请把目标放在叠大积木。先一起放稳，再等待尝试，最后拍手庆祝。',
      )
    }
    if (target >= 15 && target < 18 && id === 'move' && active.walk) {
      buildOn.splice(
        0,
        buildOn.length,
        '从已有的扶走过渡到平地自主移动。在平地上张开双手，等宝宝自愿靠近，不要求独走。',
      )
    }
    const stackNext = id === 'hands' && target >= 15 && target < 18 && !!active.clap && !active.stack
    return {
      reference: stackNext ? '尝试把两块大积木叠起来。目标和行动都要体现叠放。' : row.reference,
      example: stackNext ? '先放稳一块大积木，示范把另一块叠到上面，轮到宝宝时等一等。' : row.action,
      buildOn,
      facts,
      allowed: stackNext && active.putIn ? ['putIn'] : facts.length ? facts.map((f) => f.key) : ['age'],
    }
  }
  const prompt = { current, target, move: area('move'), hands: area('hands'), talk: area('talk') }
  const version = rows
    .filter((r) => topics.some((id) => id === r.id))
    .flatMap((r) => r.refs.map((s) => s.version))
    .join('/')
  return { day, prompt, version }
}
type Input = ReturnType<typeof growthInput>
function earlySafe(text: string, m: number) {
  const s = text.replace(/\s/g, '')
  if (
    /站|走|步|跑|爬|跳|积木|拍手|鼓掌|挥手|叫人|叫爸|叫妈|说词|说话练习|俯卧|趴|抱起|扶起|拉坐|推拉|摇晃|竖抱|枕头|吃|喝|奶|水杯|喂|食物/.test(
      s,
    )
  )
    return false
  if (m < 7 && /坐|撑起/.test(s)) return false
  if (m < 6 && /翻身|翻滚|翻到|伸手去拿|抓取/.test(s)) return false
  return m > 1 || !/抬头|竖头|握玩具|抓握/.test(s)
}
function validateStep(value: unknown, id: Area, p: Input['prompt']) {
  const row = section.parse(value)
  if (!p[id].allowed.includes(row.basis)) throw Error('引用不匹配')
  const copy = row.goal + row.action + row.observe
  if (p.target < 9 && !earlySafe(copy, p.target)) throw Error('超出低月龄互动范围')
  const match = connection[row.basis.replace(/^no_/, '') as Key]
  if (row.basis === 'callParent' && /小名|喊名字|叫名字|宝宝的名字|叫宝宝|喊宝宝|唤宝宝/.test(copy))
    throw Error('叫家人与听到名字是不同能力')
  if (match && !match.test(copy)) throw Error('活动与引用的记录不符')
  if (!anchors[id].test(row.goal + row.action)) throw Error('偏离主题')
  if (id === 'move' && /挥手|拍手|叫人|发音/.test(row.goal)) throw Error('目标不匹配')
  if (
    id === 'move' &&
    p.move.facts.some((f) => f.key === 'walk') &&
    /站起|站立|站稳|学站|扶站/.test(row.goal) &&
    !/挪|移|步|转|走/.test(row.goal)
  )
    throw Error('避免重复起步目标')
  if (p.target < 15 && /独走|独立走|独立行走|自己走|不扶.*走|跑步|踢球/.test(copy))
    throw Error('超出活动边界')
  if (p.target < 11 && /扶走|扶站|站立|行走|迈步|走路/.test(copy)) throw Error('超出活动边界')
  if (p.target < 24 && /跑步|快跑|踢球/.test(copy)) throw Error('超出活动边界')
  if (
    id === 'hands' &&
    p.target >= 11 &&
    p.target < 15 &&
    row.basis === 'age' &&
    !/挥|拍|掌|拜拜|告别|盒|放进|放入|再见/.test(copy)
  )
    throw Error('不符阶段参考')
  if (id === 'hands' && p.target >= 15 && p.target < 18 && !/拍|掌|积木|搭|叠|摞/.test(copy))
    throw Error('不符阶段参考')
  if (
    id === 'hands' &&
    p.target >= 15 &&
    p.target < 18 &&
    p.hands.facts.some((f) => f.key === 'clap') &&
    !p.hands.allowed.includes('stack') &&
    (!/叠|搭|摞|放到.+上|堆/.test(row.goal) || !/叠|搭|摞|放到.+上|堆|放在.+上/.test(row.action))
  )
    throw Error('避免重复已会动作')
  if (/绘本|图画书/.test(copy) && !p.talk.facts.some((x) => x.key === 'book' && x.value))
    throw Error('未确认物品')
  return row
}
// Invalid text never reaches the database. In partial mode rejected sections
// fall back to the cited age guide without being labelled as AI output.
export function checkGrowth(raw: unknown, input: Input, partial = false): Growth {
  const obj = envelope.parse(raw)
  const p = input.prompt
  if (p.target < 9 && !earlySafe(obj.play, p.target)) throw Error('陪玩不适龄')
  const read = (id: Area) => {
    try {
      return validateStep(obj[id], id, p)
    } catch (error) {
      if (!partial) throw error
      return null
    }
  }
  const result = schema.parse({ ...obj, move: read('move'), hands: read('hands'), talk: read('talk') })
  const accepted = topics.filter((id) => result[id])
  if (!accepted.length || new Set(accepted.map((id) => result[id]?.action)).size !== accepted.length)
    throw Error('计划内容不足')
  const personal = topics.some((id) => p[id].facts.length)
  const candidates = accepted.filter((id) => !personal || p[id].facts.length)
  if (!candidates.length) throw Error('没有与家庭记录相关的建议')
  if (!candidates.includes(result.focus)) {
    if (!partial) throw Error('重点没有家庭依据')
    result.focus = candidates[0]
  }
  return result
}
export function renderGrowth(result: Growth, { day, prompt }: Input) {
  function resolve(id: Area) {
    const value = result[id]
    if (!value) return null
    const { basis, ...content } = value
    const f = prompt[id].facts.find((x) => x.key === basis)
    const evidence = f
      ? {
          key: f.key,
          positive: !!f.value,
          label: f.value ? f.label : '家人记录为否 · ' + f.label,
          day: agoDay(day, f.ago),
          first: f.firstAgo !== undefined ? agoDay(day, f.firstAgo) : undefined,
          recent: f.recent,
          previous: f.previous,
        }
      : null
    return { ...content, evidence }
  }
  return { focus: result.focus, move: resolve('move'), hands: resolve('hands'), talk: resolve('talk') }
}
export const growthInstructions = `你是小芽。根据已确认成长记忆和分龄参考，为 target 满月龄写一份可直接使用的个性化月计划。current 是当前月龄，target 更大时是未来预览，不预测孩子将来一定会什么。
只返回 JSON，结构 {"focus":"move或hands或talk","move":{"basis":"键","goal":"一个具体的小目标","action":"家长今天如何陪玩","observe":"下次值得记录的可见反应"},"hands":{"basis":"键","goal":"...","action":"...","observe":"..."},"talk":{"basis":"键","goal":"...","action":"...","observe":"..."},"play":"一句对宝宝说的温柔短话"}。
move 大动作、hands 手部互动、talk 语言交流。每组 basis 必须从该组 allowed 原样复制一个键。focus 优先选最近有记录的组，只要有家庭记录就不能选 age 组。ago 是最近记录距今天数，firstAgo 是首次记录距今天数。recent 和 previous 是近七天与前七天的记录天数 seen 与出现天数 yes。value 为 false 是明确否定。缺失不代表不会。基于所选事实设计连贯的一小步，熟悉的动作增加一点变化或换个日常场景，刚记录的给重复机会，否定时从更简单的邀请开始。没有记录就仅依据阶段参考。不要复述事实或虚构观察。优先按 buildOn 的方向设计目标与活动，example 是无记录时的参考。不要重复已会技能作为目标。每项主题和 basis 必须关联。所有拟声词用汉字，例如“啊”“咿呀”。
goal 十六字内只写具体目标，action 三十五字内一个场景一个动作，observe 二十字内写看得见或听得见的信号。每组围绕该组 reference 与 example，动作温和，避免催促，活动有大人在旁。只用中文与中文标点。禁止医疗饮食睡眠、数字、时长、评价、宣称宝宝已经学会、指定照护人、危险物品或脱手练走。没有明确 book 为真不要提绘本。play 仅写不需要道具的对话。不要输出解释或来源。
必须遵守：禁止量化任务，不能用阿拉伯数字、次数、秒、距离、迈几步等考核指标。禁止操控宝宝的手、脚、身体，禁止调整姿势。只改编给定的家庭场景，用简单口语。每句留一个选择，观察用“看看”或“听听”开头。不要新增特定道具。
写法示范（只模仿语气，按实际证据重新设计）：goal“跟着声音转过身”，action“在宝宝身旁轻轻叫小名，等宝宝自己转过来。”，observe“看看宝宝会不会转头找你。”。只写家长自己的动作，不写怎么碰宝宝。严禁出现松手、牵拉、托住等身体干预。严禁量化目标如几次、几秒。大动作只写大人在旁守护、布置稳固空间、等待宝宝自己移动。不要输出英文标点或表情符号。`
