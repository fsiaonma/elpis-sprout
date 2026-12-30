import { areas, infantKeys, infantNote, infancy } from './infancy'
import { labels, sources, usable, type Facts, type Card } from './guide'

type Key = keyof typeof labels
export type Topic = 'move' | 'hands' | 'talk' | 'sleep' | 'food' | 'health'
export type Row = {
  reference: string
  id: Topic
  title: string
  action: string
  detail: string
  refs: (typeof sources)[string][]
  keys: Key[]
}
// Play ideas between clinical reference points, never monthly diagnostic thresholds.
const ideas = [
  '坐在垫子上陪宝宝玩，把布球放在身前，等宝宝伸手去拿。',
  '把软玩具移到身体一侧，看看宝宝会不会转身去够，随时在旁保护。',
  '靠着稳固的沙发坐下，把玩具放到宝宝够得着的地方。宝宝自己拉起身时，在旁护着。',
  '宝宝扶稳沙发时，把玩具往旁边挪一点，等宝宝自己挪步。',
  '在稳固的沙发旁蹲下，邀请宝宝扶着走向你。不催着松手。',
  '清空沙发边的地面，陪宝宝扶着家具去拿喜欢的布书。',
  '在平坦地面蹲到宝宝面前，张开双手等宝宝自己走来。',
  '把两个大软垫当成起点和终点，陪宝宝在平坦的空地上来回走。',
  '请宝宝把布偶送给坐在几步外的家人，愿意停下就休息。',
  '一起走去洗手，在转弯的地方停一停，等宝宝跟上。',
  '散步时让宝宝选一棵近处的树，一起慢慢走过去。',
  '把布球轻轻滚出去，陪宝宝走过去捡回来。',
  '在空地上玩“走一走、停一停”，让宝宝带头。',
  '一起走到玩具筐前，把手里的布偶送回家。',
  '在平地上绕过一个大纸箱，和宝宝在另一边碰面。',
  '在安全的空地上放一个软球，示范踢一下，再换宝宝试试。',
]
export function monthly(m: number, region: string, day: string, facts: Facts = {}): Row[] {
  if (!Number.isInteger(m) || m < 1 || m > 24 || !day) return []
  const out: Row[] = []
  const add = (
    id: Topic,
    title: string,
    action: string,
    detail: string,
    ids: string[],
    keys: Key[] = [],
    reference = detail,
  ) => {
    const refs = ids.map((key) => sources[key])
    if (
      refs.every(
        (s) =>
          usable(s, day) &&
          s.url?.startsWith('https://') &&
          m >= s.from &&
          m <= s.to &&
          (region === 'cn' || !s.region.startsWith('中国大陆')),
      )
    )
      out.push({ id, title, action, detail, refs, keys, reference })
  }
  const early = infancy[m - 1]
  if (early) {
    for (const id of areas) {
      const [key, title, action] = early[id]
      add(id, title, action, infantNote(early, m), [early.source], [key], title)
    }
    const sleepRange = m < 4 ? '14–17' : '12–16'
    add(
      'sleep',
      sleepRange + ' 小时 / 天，含小睡',
      '把白天每次小睡和夜里睡着的时间加起来，看看几天的变化。',
      '全天睡眠范围供参考，不用按固定时间表追时长。',
      ['sleep'],
      ['night'],
    )
    const milk = m < 6
    add(
      'food',
      milk
        ? '按需喂奶，留意饥饱信号'
        : m === 6
          ? '继续喂奶，从少量辅食开始'
          : '继续喂奶，辅食逐步到每天 2–3 餐',
      milk
        ? '宝宝转头找奶、把手靠近嘴时，留意是否想吃奶。闭嘴或转开时先停一停。'
        : '从少量开始，按接受情况慢慢增加。看宝宝是否愿意张口，闭嘴或转头就停一停。',
      milk
        ? '世界卫生组织建议前 6 个月纯母乳喂养。亲喂不用换算毫升，配方或混合喂养的具体安排请咨询儿保医生。'
        : '满 6 个月起添加辅食，6～8 月龄逐步增加到每天 2–3 餐，继续喂奶，不强求吃完。',
      ['earlyFood', 'cues'],
      milk ? [] : ['appetite'],
    )
    if (region === 'cn') {
      const visit = m === 1 ? 1 : m <= 3 ? 3 : m <= 6 ? 6 : 8
      add(
        'health',
        (m === 1 ? '满月体检' : m === visit ? '本月儿保' : '下次儿保 ' + visit + ' 月龄') + '，核对接种证',
        '联系社区儿保确认体检时间，翻看接种证上的预约日期，有疑问向接种门诊核实。',
        '体检和疫苗接种分别安排，具体日期以当地门诊通知为准。',
        ['earlyCare'],
      )
    } else
      add(
        'health',
        '核对当地体检和接种日程',
        '查看宝宝的接种记录，向当地儿保服务机构确认预约。',
        '这里不推断下一针或补种时间。',
        [],
      )
    return out
  }
  const i = m < 11 ? 0 : m < 15 ? 1 : m < 18 ? 2 : m < 24 ? 3 : 4
  const ref = [['nine', 'one', 'fifteen', 'half', 'two'][i]]
  const stage = ['9 月龄', '周岁', '15 月龄', '18 月龄', '两周岁'][i]
  const observe =
    stage +
    '观察参考' +
    (m === 11 ? '，可以提前一起玩。' : '。') +
    '每个宝宝节奏不同。有担心或原来会的动作消失了，及时咨询儿保医生。'
  const movement: Key[][] = [['sit'], ['stand', 'walk'], ['steps'], ['independent'], ['run', 'kick']]
  const walking = i === 1 && (facts.walk || facts.steps)
  const talking = i === 1 && facts.callParent
  const clapping = i === 1 && facts.clap

  add(
    'move',
    [
      '自己坐稳，腾出双手玩',
      walking ? '留出一条安全的活动路线' : '扶着站起，沿家具挪步',
      '试着独立走几步',
      '不扶东西自己走',
      '跑一跑，踢一踢球',
    ][i],
    walking
      ? '跟着宝宝常走的路线蹲下看看，移走绊脚物，检查家具是否稳固。让宝宝按自己的节奏停下或转身。'
      : ideas[m - 9],
    observe + (i === 1 ? ' 周岁重点看扶走，不要求独走。' : ''),
    walking ? [...ref, 'safe'] : ref,
    movement[i],
    [
      '坐着玩时，可以不用大人扶，腾出双手拿玩具。',
      '扶着稳固的家具自己站起来，双手扶稳后试着向旁边挪步。周岁前后不用急着独走。',
      '在平地上短暂松手，自己往前走几步。',
      '不用扶家具或牵手，也能自己走到想去的地方。',
      '能从走变成跑，也会抬脚把面前的球踢出去。',
    ][i],
  )
  const hands: Key[][] = [
    ['transfer'],
    ['clap', 'wave', 'putIn'],
    ['clap', 'stack'],
    ['dress', 'imitate'],
    ['bothHands'],
  ]
  add(
    'hands',
    [
      '两手换玩具，玩躲猫猫',
      clapping ? '轮流拍手，等宝宝带头' : m === 13 ? '把玩具放进盒子，再拿出来' : '一起拍拍手，挥手说再见',
      '高兴时拍手，试着叠积木',
      '伸手穿袖子，模仿做家务',
      '双手配合，打开盒盖',
    ][i],
    [
      '把大布偶递到一只手边，等宝宝换手。再用双手遮住自己的脸，玩一次躲猫猫。',
      clapping
        ? '宝宝拍手时跟着拍两下，停一停看看宝宝会不会再来一轮。'
        : m === 13
          ? '放一个大布偶到敞口盒里，再拿出来。轮到宝宝时，留点时间让宝宝自己试。'
          : m === 12
            ? '唱一句熟悉的儿歌，拍两下手，停一停，看看宝宝会不会接着拍。'
            : '和宝宝面对面拍两下手，停一停。宝宝看过来或伸出手时，再接着玩。',
      '宝宝完成一件小事时一起拍手庆祝。再示范把两块大积木叠起来。',
      '穿衣时让宝宝自己伸出手臂，擦桌子时也给宝宝一块小布。',
      '选一个轻巧、没有小零件的盒子，示范一手扶稳、一手拿盖，再交给宝宝试。',
    ][i],
    i === 1 ? '周岁可以一起玩拍手游戏。兴奋时主动拍手可在稍后继续观察。' : observe,
    ref,
    hands[i],
    [
      '能把玩具从一只手换到另一只手，玩躲猫猫时会有表情回应。',
      '可以和你玩拍手游戏、挥手告别，试着把玩具放进盒子。先看宝宝是否愿意回应，不急着让宝宝主动拍手。',
      '高兴时会主动拍手，也开始尝试把两块积木叠起来。',
      '换衣服时会主动把手伸进袖子，也会模仿大人擦桌子。',
      '会一手扶住盒子，另一只手打开盖子。',
    ][i],
  )
  const language: Key[][] = [
    ['nameResponse', 'echo'],
    ['callParent', 'echo'],
    ['point', 'words'],
    ['instruction', 'words'],
    ['twoWords'],
  ]
  add(
    'talk',
    [
      '听到名字看过来，咿呀回应',
      talking ? '接住宝宝的称呼，回应一句话' : m === 11 ? '听家人的称呼，尝试叫人' : '尝试用称呼叫爸爸、妈妈',
      '指向想要的东西，试说新词',
      '听懂一步指令，尝试说几个词',
      '把两个词连起来说',
    ][i],
    [
      '叫一次小名，等宝宝看你。模仿宝宝刚发出的声音，再停一停。',
      talking
        ? '宝宝叫你时，看着宝宝回应“我在这里”，再说说正在做的事。'
        : m === 13
          ? '和家人玩躲猫猫，露面时说出家人的称呼。留意宝宝是否会用固定的声音叫这个人。'
          : '家人走近时说“爸爸来了”或“妈妈来了”。看看宝宝会不会对着这个人用固定的称呼，单纯重复音节也可以回应。',
      '拿出球和书让宝宝选，等宝宝指一指，再说出名字。留意爸爸妈妈之外的一两个词。',
      '收玩具时先只说“把球给我”，等宝宝回应。听听除爸妈之外有没有三个或更多常用词。',
      '宝宝说“球”时，接一句“要球”或“踢球”，等一等，给宝宝接话的时间。',
    ][i],
    observe,
    ref,
    language[i],
    [
      '听到小名会看过来，能连续发出几种不同的声音。',
      '看到熟悉的家人，试着用固定的声音称呼对方。对着人叫和随口重复音节可以分开观察。',
      '会指向想要的东西，试着说出爸妈之外的一两个词。',
      '不用手势提示也能听懂简单的一步指令，开始试说更多日常用词。',
      '能把两个词组合起来表达需要，例如“还要奶”。',
    ][i],
  )
  const infant = m < 12
  add(
    'sleep',
    (infant ? '12–16' : '11–14') + ' 小时 / 天，含小睡',
    infant
      ? '早上起床后玩一会儿，上午和午后看困意安排小睡，晚上洗漱、读书、关灯。'
      : '早上尽量在相近时间起床，午餐后留出休息时间，白天按困意小睡。晚上洗漱、读书、关灯。',
    '把白天小睡和夜间实际睡眠相加，观察几天的节奏。时间范围供安排作息参考。',
    ['sleep'],
    ['night'],
    '把夜里睡着的时间和白天每次小睡加在一起，连续看几天，了解宝宝自己的节奏。',
  )
  if (region === 'cn') {
    add(
      'food',
      infant
        ? '奶约 600 mL / 天，辅食 2–3 餐'
        : m === 24
          ? '奶及奶制品 300–500 mL / 天，三餐两点'
          : '奶及奶制品约 500 mL / 天，和家人同餐',
      infant
        ? '把奶和辅食错开安排。宝宝主动张口时继续，转头或闭嘴时先停一停。'
        : '和家人一起吃饭，让宝宝试着自己用勺。奶及奶制品合计参考，继续母乳喂养时也计入母乳。',
      '参考托育机构的每日膳食安排，年龄分段逐渐过渡。亲喂不用换算毫升，不追量、不强喂。特殊喂养需要请咨询儿保医生。',
      ['milk', 'food'],
      ['selfFeed'],
      '奶量按全天合计，亲喂不用换算毫升。观察宝宝主动张口、转头或闭嘴的信号，按意愿进食。',
    )
    const visit = m <= 12 ? 12 : m <= 18 ? 18 : 24
    const done = visit === 12 && facts.check12
    const booked = visit === 12 && facts.booked
    const check = done
      ? '周岁儿保已完成'
      : booked
        ? '已约周岁儿保'
        : visit === m
          ? '本月儿保'
          : m === 11
            ? '预约周岁儿保'
            : '下次儿保 ' + visit + ' 月龄'
    const shot =
      m === 9
        ? '核对 A 群流脑第二剂'
        : m === 18
          ? '核对百白破、麻腮风和甲肝'
          : m === 24
            ? '核对乙脑和甲肝剂型'
            : '核对接种证'
    const reminder =
      m === 9
        ? '按接种证核对 A 群流脑多糖疫苗第二剂。'
        : m === 18
          ? '核对百白破第四剂、麻腮风第二剂及甲肝首剂。'
          : m === 24
            ? '核对乙脑减毒第二剂或灭活第三剂。甲肝选用灭活疫苗时，核对第二剂。'
            : '翻到接种证的预约栏，确认下一针日期。有漏种或不确定的针次，带证向门诊核实。'
    add(
      'health',
      check + '，' + shot,
      reminder +
        (done
          ? ''
          : booked
            ? ' 体检前准备好儿童保健手册，记下想问医生的问题。'
            : ' 联系社区儿保，确认 ' + visit + ' 月龄体检时间，带上儿童保健手册和想问的问题。'),
      '中国大陆国家免疫规划参考。小芽不知道宝宝实际接种情况，具体针次、间隔及补种以接种证和当地门诊为准。',
      ['nhc', 'vaccine'],
      done ? [] : m === 11 && !booked ? ['booked'] : m === 12 ? ['check12'] : [],
      (done ? '已记录周岁儿保。' : booked ? '周岁儿保已预约。' : visit + ' 月龄是儿保随访节点。') +
        '接种安排以接种证和当地门诊为准，月龄不能代替实际接种史。',
    )
  } else {
    add(
      'food',
      '和当地儿保人员确认喂养量',
      '带上最近几天的饮食记录，询问奶量与餐次安排。',
      '这里不套用其他地区的饮食标准。',
      [],
    )
    add(
      'health',
      '核对当地体检和接种日程',
      '查看宝宝的接种记录，向当地儿保服务机构确认预约。',
      '这里不推断下一针或补种时间。',
      [],
    )
  }
  return out
}

// Observations are independent from whether an adult completed a suggested activity.
const byTopic: Record<Topic, Key[]> = {
  move: [...infantKeys(7, 'move'), 'sit', 'crawl', 'stand', 'walk', 'steps', 'independent', 'run', 'kick'],
  hands: [
    ...infantKeys(7, 'hands'),
    'transfer',
    'clap',
    'wave',
    'putIn',
    'stack',
    'dress',
    'imitate',
    'bothHands',
  ],
  talk: [
    ...infantKeys(7, 'talk'),
    'nameResponse',
    'echo',
    'callParent',
    'point',
    'words',
    'instruction',
    'twoWords',
  ],
  sleep: ['night'],
  food: ['selfFeed', 'appetite'],
  health: ['booked', 'check12', 'teeth'],
}
const contextKeys: Partial<Record<Topic, Key[]>> = {
  move: ['drawer', 'locked', 'safeHome'],
  hands: ['goodbye', 'find'],
  talk: ['book'],
}
export function pendingFacts(id: Topic, draft: Facts): Facts {
  const keys = [...byTopic[id], ...(contextKeys[id] || [])]
  const values: Facts = {}
  for (const key of keys) if (draft[key] !== undefined) values[key] = draft[key]
  if (id === 'sleep' && draft.night && draft.wakes) values.wakes = draft.wakes
  return values
}
export function observedKeys(row: Row, facts: Facts) {
  return byTopic[row.id].filter((k) => facts[k] === true && !(k === 'booked' && facts.check12))
}

export const isSkill = (id: Topic) => id === 'move' || id === 'hands' || id === 'talk'

// Past views receive only the observations from that month. A future view
// compares today's confirmed abilities against the selected stage, never
// projecting today's routines or health history into the future.
export function guideRows(m: number, region: string, day: string, facts: Facts, offset: number) {
  const base = offset > 0 ? monthly(m - offset, region, day) : []
  return monthly(m, region, day, offset === 0 ? facts : {}).map((row) => {
    const known = observedKeys(row, facts)
      .filter((k) => {
        if (m >= 9) return true
        const id = row.id
        if (id === 'move' || id === 'hands' || id === 'talk')
          return infantKeys(m, id).some((key) => key === k)
        return row.keys.includes(k) || k === 'teeth'
      })
      .filter((key) => offset <= 0 || (isSkill(row.id) && row.keys.includes(key)))
    if (offset <= 0) {
      if (row.id === 'sleep' && facts.night === false) known.push('night')
      if (m >= 6 && row.id === 'food' && facts.appetite === false) known.push('appetite')
    }
    const previous = base.find((r) => r.id === row.id)
    const newFocus =
      !!previous && isSkill(row.id) && row.keys.some((k) => !previous.keys.includes(k) && !known.includes(k))
    if (offset >= 0 && row.id === 'hands' && row.keys.includes('stack')) {
      if (facts.clap && !facts.stack) {
        row.title = '试着把两块积木叠起来'
        row.action = '把两块大积木放在宝宝面前，示范把一块叠到另一块上，再让宝宝自己试试。'
      } else if (facts.stack && !facts.clap) {
        row.title = '高兴时会不会主动拍手？'
        row.action = '宝宝叠好积木时，和宝宝一起拍手庆祝，停一停看看宝宝的回应。'
      } else if (facts.stack && facts.clap) {
        row.title = '轮流叠积木，一起拍手庆祝'
        row.action = '你放好一块，让宝宝叠上另一块。一起拍手庆祝，再换宝宝先放。'
      }
    }
    return { ...row, known, newFocus }
  })
}

type ActionSet = Record<'items' | 'finished' | 'paused' | 'hidden', Card[]>
function actionTopic(c: Card): Topic {
  if (c.kind === '安全' || c.kind === '动作') return 'move'
  if (c.kind === '保健') return 'health'
  if (c.kind === '吃饭') return 'food'
  if (c.kind === '认知' || ['byePrep', 'watchone', 'gesture', 'goodbye'].includes(c.id)) return 'hands'
  return 'talk'
}
export function groupActions(plan?: ActionSet) {
  const empty = (): ActionSet => ({ items: [], finished: [], paused: [], hidden: [] })
  const groups: Record<Topic, ActionSet> = {
    move: empty(),
    hands: empty(),
    talk: empty(),
    sleep: empty(),
    food: empty(),
    health: empty(),
  }
  if (plan)
    for (const state of ['items', 'finished', 'paused', 'hidden'] as const)
      for (const card of plan[state]) groups[actionTopic(card)][state].push(card)
  return groups
}
