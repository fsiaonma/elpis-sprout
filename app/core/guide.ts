import { infancy, infantLabels, infantNote } from './infancy'
import { z } from 'zod'
function date(s: string) {
  const d = new Date(s + 'T00:00:00Z')
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(+d) || d.toISOString().slice(0, 10) !== s)
    throw Error('日期无效')
  return d
}
export function age(birth: string, today: string) {
  const b = date(birth),
    t = date(today)
  if (t < b) throw Error('生日在未来')
  const y = b.getUTCFullYear(),
    m0 = b.getUTCMonth()
  let m = (t.getUTCFullYear() - y) * 12 + t.getUTCMonth() - m0
  const mark = (i: number) =>
    Date.UTC(y, m0 + i, Math.min(b.getUTCDate(), new Date(Date.UTC(y, m0 + i + 1, 0)).getUTCDate()))
  if (+t < mark(m)) m--
  return { m, days: (+t - mark(m)) / 86400000 }
}
export const carers = ['妈妈', '爸爸', '奶奶', '爷爷', '外婆', '外公', '阿姨', '家人'] as const
export const labels = {
  ...infantLabels,
  sit: '能独坐',
  transfer: '会换手拿玩具',
  nameResponse: '听到小名会看过来',
  putIn: '会把玩具放进盒子',
  stack: '会叠两块积木',
  words: '会说新的词',
  independent: '会独立行走',
  dress: '会伸手穿袖子',
  imitate: '会模仿做家务',
  instruction: '能听懂一步指令',
  run: '会跑',
  kick: '会踢球',
  twoWords: '会连说两个词',
  bothHands: '会用双手配合开盒',
  steps: '能独立走几步',
  clap: '会拍手',
  callParent: '会叫家人',
  walk: '开始扶走',
  drawer: '爱翻抽屉',
  locked: '抽屉装锁',
  stand: '会扶站',
  crawl: '会爬行',
  safeHome: '家中已做防护',
  echo: '爱模仿发音',
  point: '会指物',
  wave: '会挥手再见',
  find: '喜欢藏找',
  goodbye: '分开时哭闹',
  selfFeed: '想自己吃饭',
  book: '家有绘本',
  booked: '已约周岁儿保',
  check12: '已做周岁儿保',
  night: '夜里醒来',
  appetite: '吃饭积极性下降',
  teeth: '正在长牙',
  risk: '健康或安全担忧',
}
const who = z.enum(carers)
const schema = z
  .object({
    limbs: z.boolean(),
    nearFace: z.boolean(),
    face: z.boolean(),
    headUp: z.boolean(),
    openHands: z.boolean(),
    smile: z.boolean(),
    steadyHead: z.boolean(),
    grip: z.boolean(),
    coo: z.boolean(),
    roll: z.boolean(),
    reach: z.boolean(),
    turns: z.boolean(),
    leanSit: z.boolean(),
    sit: z.boolean(),
    transfer: z.boolean(),
    nameResponse: z.boolean(),
    putIn: z.boolean(),
    stack: z.boolean(),
    words: z.boolean(),
    independent: z.boolean(),
    dress: z.boolean(),
    imitate: z.boolean(),
    instruction: z.boolean(),
    run: z.boolean(),
    kick: z.boolean(),
    twoWords: z.boolean(),
    bothHands: z.boolean(),
    echo: z.boolean(),
    point: z.boolean(),
    goodbye: z.boolean(),
    find: z.boolean(),
    selfFeed: z.boolean(),
    stand: z.boolean(),
    crawl: z.boolean(),
    safeHome: z.boolean(),
    booked: z.boolean(),
    wave: z.boolean(),
    check12: z.boolean(),
    steps: z.boolean(),
    clap: z.boolean(),
    callParent: z.boolean(),
    walk: z.boolean(),
    drawer: z.boolean(),
    locked: z.boolean(),
    book: z.boolean(),
    night: z.boolean(),
    wakes: z.string().regex(/^(?:[1-9]|1[0-9]|20)(?:–(?:[1-9]|1[0-9]|20))?$/),
    appetite: z.boolean(),
    teeth: z.boolean(),
    risk: z.boolean(),
    carer: who,
    temporary: z.boolean(),
    minutes: z.number().int().min(1).max(60),
  })
  .partial()
  .strict()
  .refine(
    (f) =>
      !f.wakes ||
      (f.night === true &&
        (!f.wakes.includes('–') || Number(f.wakes.split('–')[0]) < Number(f.wakes.split('–')[1]))),
  )
export type Facts = z.infer<typeof schema>
export const validate = (v: unknown) => schema.parse(v)
export type Entry = {
  day: string
  facts: Facts
  month: number
  note?: string
  by?: 'guardian' | 'carer'
  source?: 'ai' | 'manual' | 'rules'
}
export const uncertain = (s: string) => /好像|可能|也许|是不是|不知道|不确定|会不会|能不能|[?？]|或许/.test(s)
export const futureOnly = (s: string) =>
  /明天|明早|明晚|打算|计划|准备|想买|想让|后天|下周|下个月|改天|考虑|要不要/.test(s)
export function extract(s: string) {
  const f: Facts = {}
  for (let part of s.split(/[，。；,！、\n]|但(?:是)?|不过/)) {
    if (uncertain(part) || futureOnly(part)) continue
    part = part.replace(/今儿个?|今朝/g, '今天').replace(/阿爸|爹地|孩儿他爸/g, '爸爸')
    if (/^(不对|说错了|改口)$/.test(part.trim())) continue
    const neg = /没开始|没学会|还没|没有|不会|不再|并未|不爱|没在|没装|未装|不喜欢|不哭了|不想|尚未/.test(
      part,
    )
    if (/夜醒|夜里.*醒|半夜.*醒|晚上.*醒|昨晚.*醒|晚间.*醒|夜间.*醒|睡整觉/.test(part)) {
      f.night = !/没.{0,2}醒|不再.{0,2}醒|不醒|睡整觉|夜醒消失|醒了?零次|醒了?0次/.test(part)
      delete f.wakes
      const count = part.match(
        /醒(?:来|了|大概|约|有|个)*\s*([一二两三四五六七八九十1-9])(?:[到至~～–-]?([一二两三四五六七八九1-9]))?\s*[次回]/,
      )
      const exact = part.match(/醒(?:来|了|大概|约|有|个)*\s*(1[0-9]|20)\s*[次回]/)
      if (f.night && exact) f.wakes = exact[1]
      else if (f.night && count) {
        const num = (x: string) => Number(x) || '零一二三四五六七八九十'.indexOf(x.replace('两', '二'))
        const a = num(count[1]),
          b = count[2] ? num(count[2]) : 0
        if (!count[2]) f.wakes = String(a)
        else if (a < b && !/\d{2}/.test(count[0])) f.wakes = a + '–' + b
      }
    }
    if (/吃饭|吃得|胃口|食欲|饭量|吃东西/.test(part)) {
      if (/恢复|和以前一样|变好|好转|正常|又积极|又愿意/.test(part)) f.appetite = false
      else if (/下降|不如|变差|变小|少了|不积极|差了|不太好|没.{0,5}积极|不爱吃|不太愿意/.test(part))
        f.appetite = true
    }
    if (/长牙|出牙|冒牙/.test(part)) f.teeth = !neg
    if (/学.{0,6}(说话|发音|叫声|声音|说|叫)|模仿.{0,6}(发音|说话|叫|声音)|跟着.{0,4}(说|叫)/.test(part))
      f.echo = !neg
    if (/用手指|指着|指东西|指物/.test(part)) f.point = !neg
    if (/一走.*哭|离开.*哭|黏人|粘人|分开.*哭|分离焦虑|黏妈妈|粘妈妈|出门.*哭/.test(part)) f.goodbye = !neg
    if (/找.*藏|藏.*找|躲猫猫|藏猫猫/.test(part)) f.find = !neg
    if (/抢勺|抓勺|自己.{0,4}(吃|进食|拿勺)|自主进食/.test(part)) f.selfFeed = !neg
    if (!/教|练习|引导|试着|正在学|希望|鼓励|想学|如果|模仿|跟着说|[吗么]$/.test(part.trim())) {
      const noSkill = neg || /不能|不肯|没能|没会/.test(part)
      if (!/^(我|爸爸|妈妈|家人|大人)/.test(part.trim())) {
        if (/手脚.{0,3}动|动动手脚|挥动手脚/.test(part)) f.limbs = !noSkill
        if (/手.{0,4}(靠近|放到|放在)(嘴|脸)/.test(part)) f.nearFace = !noSkill
        if (/(喜欢|爱|会|能|开始)看(人脸|我的脸|妈妈的脸|爸爸的脸)/.test(part)) f.face = !noSkill
        if (/趴.{0,8}抬头/.test(part)) f.headUp = !noSkill
        if (/(张开|打开)小?手|小?手.{0,3}张开/.test(part)) f.openHands = !noSkill
        if (/回应微笑|对(着)?(我|妈妈|爸爸)笑|逗笑了/.test(part)) f.smile = !noSkill
        if (/头(部)?.{0,4}(很稳|稳了|保持稳定|稳稳)/.test(part)) f.steadyHead = !noSkill
        if (/握住(了)?(玩具|摇铃)/.test(part)) f.grip = !noSkill
        if (/咿呀/.test(part) && !/模仿|学着|跟着/.test(part)) f.coo = !noSkill
        if (/趴.{0,6}翻.{0,4}(仰|躺)|(?:会|能|自己|开始|第一次)翻身/.test(part)) f.roll = !noSkill
        if (/伸手(去)?够(到|着|了)?(玩具|摇铃)/.test(part)) f.reach = !noSkill
        if (/轮流(发声|出声)/.test(part)) f.turns = !noSkill
        if (/坐.{0,6}手撑住/.test(part)) f.leanSit = !noSkill
      }
      if (/(会|能|自己|主动|开始|第一次)拍(拍)?手/.test(part)) f.clap = !noSkill
      if (/(会|能|主动|开始|第一次)叫(人|妈妈|爸爸|奶奶|爷爷|姥姥|外公|外婆)/.test(part))
        f.callParent = !noSkill
      if (
        !/扶|牵/.test(part) &&
        /(?:独立|独自|自己)(?:能|会)?走(?:路|了|几步|[一二两三四五六七八九十0-9]+步)|(?:会|能)走路/.test(part)
      )
        f.steps = !noSkill
    }
    if (/扶.{0,6}站/.test(part)) f.stand = !neg
    if (/会爬|爬行|开始爬/.test(part)) f.crawl = !neg
    if (/安全改造|安全防护|居家防护/.test(part) && /已经|已做|完成|做好|做过/.test(part)) f.safeHome = !neg
    if (/周岁|一岁|12个月/.test(part) && /约好|预约了|已约|已预约/.test(part)) f.booked = !neg
    if (/扶.{0,8}(走|挪)|扶走/.test(part) && !/想让|打算|怎样|准备教|能不能|是否|[?？]/.test(part))
      f.walk = !neg
    if (/(翻|开|拉|玩|摸|碰).{0,4}抽屉/.test(part)) f.drawer = !neg
    if (
      /抽屉.*(锁|锁好)|装.{0,2}抽屉锁/.test(part) &&
      !/准备|打算|想|计划|需要|要装|还要|明天|将要|考虑|建议|打算|应该/.test(part)
    ) {
      if (neg || /没锁|坏了|未锁|解锁/.test(part)) f.locked = false
      else if (/已|装好|装了|上锁了|锁上|锁好|加了/.test(part)) f.locked = true
    }
    if (/挥手|招手|摆手/.test(part) && /会|能|开始|可以/.test(part)) f.wave = !neg
    if (
      /周岁|12个?月|一岁/.test(part) &&
      /体检|儿保/.test(part) &&
      /做完|做过|做了|结束|完成|已做/.test(part)
    )
      f.check12 = !neg
    if (/绘本|图画书|图书/.test(part)) f.book = !neg
    const c = carers
      .filter((x) => part.includes(x))
      .sort((a, b) => part.lastIndexOf(b) - part.lastIndexOf(a))[0]
    if (
      c &&
      !/不带|没带|不能|没空|不陪|没陪|不是|昨天|上周/.test(part) &&
      /带|照顾|照护|照看|陪|看娃/.test(part)
    ) {
      f.carer = c
      f.temporary = /今天|临时|今日|今晚/.test(part)
    }
    const t = part.match(/(\d+|[一二两三四五六七八九十]+)\s*分(钟|(?=$|[，。, ]))/)
    if (t && !/昨天|上周/.test(part)) {
      const num = (s: string) => '零一二三四五六七八九'.indexOf(s.replace('两', '二'))
      const [a, b] = t[1].split('十')
      const n = Number(t[1]) || (b === undefined ? num(a) : (num(a) || 1) * 10 + num(b))
      if (n > 0 && n <= 60) f.minutes = n
    }
  }
  if (
    /发青|叫不醒|给多少药|喘不上|喘不过|卡住|被噎|失去意识|没反应|不能动|不呼吸|晕倒|发烧|发热|咳嗽|呕吐|腹泻|生病|退步|倒退|退化|以前会|突然不会|现在不会|受伤|跌落|摔|烫伤|误吞|误食|窒息|抽搐|呼吸|昏迷|过敏|不舒服|用药|吃药|剂量|高烧|便血|拉肚子|疼痛|呛|没精神|发紫|丧失|不省人事|昏睡|中毒|吞下|吞了|不会了|没反应|抽风|高热|不吃不喝|受凉|感冒|溺水|出血|疹子|肺炎|感染|高烧|药量|退烧|吃多少药/.test(
      s,
    )
  )
    return { risk: true } as Facts
  return f
}
export function fold(events: Entry[], day: string, asOf = day) {
  const f: Facts = {}
  for (const e of [...events].sort((a, b) => a.day.localeCompare(b.day))) {
    if (asOf !== 'future' && e.day > asOf) continue
    if (e.facts.night !== undefined) delete f.wakes
    const { temporary, minutes, carer, ...stable } = e.facts
    Object.assign(f, stable)
    if (day === 'future' || Date.parse(asOf) - Date.parse(e.day) >= 7 * 86400000) {
      if (stable.night !== undefined) {
        delete f.night
        delete f.wakes
      }
      if (stable.appetite !== undefined) delete f.appetite
      if (stable.teeth !== undefined) delete f.teeth
    }
    // 比较最近一次记录的发生日，保留旧记录供回顾；长期观察和已处理事项不自动反转。
    if (Date.parse(asOf) - Date.parse(e.day) >= 14 * 86400000 && stable.goodbye !== undefined)
      delete f.goodbye
    if (Date.parse(asOf) - Date.parse(e.day) >= 30 * 86400000) {
      if (stable.find !== undefined) delete f.find
      if (stable.selfFeed !== undefined) delete f.selfFeed
    }
    if (carer && (!temporary || e.day === day)) {
      f.carer = carer
      f.temporary = !!temporary
    }
    if (minutes && e.day === day) f.minutes = minutes
  }
  return f
}

const source = (name: string, url: string, region: string, range: string, from = 9, to = 24) => ({
  name,
  url,
  region,
  range,
  from,
  to,
  checked: '2026-12-30',
  valid: true,
  locator: '',
  version: '2026.12.30-1',
  reviewBy: '2027-03-30',
  status: 'pending' as 'pending' | 'approved' | 'withdrawn',
  reviewer: '',
  withdrawnVersion: '',
})
const cdc = (m: string, title: string, start: number, end: number) =>
  source(
    '美国 CDC · ' + title + '里程碑',
    'https://www.cdc.gov/act-early/milestones/' + m + '.html',
    '美国 · 观察参考',
    title + '节点，邻近阶段活动参考',
    start,
    end,
  )
export const sources: Record<string, ReturnType<typeof source>> = {
  first: source(
    '美国儿科学会 · 满月发育观察',
    'https://www.healthychildren.org/English/ages-stages/baby/Pages/Developmental-Milestones-1-Month.aspx',
    '美国 · 观察参考',
    '1 月龄',
    1,
    1,
  ),
  twoMonths: cdc('2-months', '2 月龄', 2, 3),
  fourMonths: cdc('4-months', '4 月龄', 4, 5),
  sixMonths: cdc('6-months', '6 月龄', 6, 7),
  earlyFood: source(
    '世界卫生组织 · 婴幼儿喂养',
    'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
    '全球',
    '母乳喂养与 6 月龄起添加辅食',
    1,
    8,
  ),
  cues: source(
    '美国 CDC · 识别饥饱信号',
    'https://www.cdc.gov/infant-toddler-nutrition/mealtime/signs-your-child-is-hungry-or-full.html',
    '美国 · 喂养参考',
    '出生后至 2 岁',
    1,
    8,
  ),
  earlyCare: source(
    '中国政府网 · 儿童健康管理',
    'https://app.www.gov.cn/govdata/gov/202502/09/524439/article.html',
    '中国大陆',
    '婴儿期健康检查',
    1,
    8,
  ),
  sleep: source(
    '世界卫生组织 · 5 岁以下儿童睡眠与活动指南',
    'https://www.who.int/en/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more',
    '全球',
    '0～3、4～11 月龄、1～2 岁，含日间小睡',
    1,
  ),
  milk: source(
    '国家卫健委 · 托育机构婴幼儿喂养与营养指南（试行）',
    'https://zc.gjzwfw.gov.cn/art/2022/11/29/art_14_60864.html',
    '中国大陆',
    '托育机构膳食安排参考，非个人处方',
  ),
  vaccine: source(
    '国家免疫规划疫苗儿童免疫程序表（2026 年版）',
    'https://www.sayibak.gov.cn/sybkq/c123254/202611/cb1333cfe5f34b22904733b0e508909c.shtml',
    '中国大陆',
    '国家免疫规划，以当地接种门诊确认为准',
  ),
  food: source(
    '国家卫健委 · 婴幼儿辅食添加营养指南 WS/T 678—2020',
    'https://www.nhc.gov.cn/fzs/c100048/202005/69a4ae35ff314ebbb34d281196a6dc87/files/1733125339160_47351.pdf#page=4',
    '中国大陆',
    '6～24 月龄 · 回应饥饱信号',
  ),
  connect: source(
    '国家卫健委 · 3 岁以下婴幼儿养育风险咨询表 A1',
    'https://www.nhc.gov.cn/wjw/c100378/202502/658e7e4eb5024746b13186ac0f97a27b/files/1741749469580_51223.pdf#page=1',
    '中国大陆',
    '6～18 月龄 · 亲子交流',
    9,
    18,
  ),
  separate: source(
    '英国 NHS · 陪孩子适应短暂分离',
    'https://www.nhs.uk/baby/babys-development/behaviour/separation-anxiety/',
    '英国 · 亲子互动',
    '6 月龄～3 岁',
  ),
  emergency: source(
    '北京市政府 · 120 急救电话',
    'https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202607/t20260713_4759730.html',
    '中国大陆',
    '全年龄紧急情况',
  ),
  nhc: source(
    '国家卫健委 · 0～6 岁儿童健康管理服务规范（第三版）',
    'https://www.nhc.gov.cn/ewebeditor/uploadfile/2017/03/20170329103413888.pdf#page=33',
    '中国大陆',
    '0～6 岁',
  ),
  bj: source(
    '北京市基本公共服务实施标准 · 儿童健康管理',
    'https://fgw.beijing.gov.cn/fgwzwgk/2024zcwj/bwqtwj/202204/W020240625572144865479.pdf#page=7',
    '北京 · 地方示例',
    '0～6 岁',
  ),
  fall: source(
    '福建省卫健委 · 儿童居家安全与防跌倒',
    'https://wjw.fj.gov.cn/ztzl/jkjy/jksh/202403/t20240325_6418826.htm',
    '中国大陆 · 通用安全',
    '儿童期',
  ),
  safe: source(
    '美国消费品安全委员会 · 居家防护装置',
    'https://www.cpsc.gov/safety-education/safety-guides/kids-and-babies/Childproofing-Your-Home?language=en',
    '美国 · 通用安全',
    '儿童期',
  ),
  nine: cdc('9-months', '9 月龄', 8, 11),
  one: {
    ...cdc('1-year', '1 周岁', 11, 14),
    range: '1 周岁节点 · 11 月龄仅作提前互动参考',
  },
  fifteen: cdc('15-months', '15 月龄', 15, 17),
  half: cdc('18-months', '18 月龄', 18, 23),
  two: cdc('2-years', '2 周岁', 24, 24),
}
const locators: Record<string, string> = {
  first: 'Movement / Visual · 手脚活动、手靠近脸与注视人脸',
  twoMonths: 'Movement / Social · 抬头、张手和回应微笑',
  fourMonths: 'Movement / Language · 头部稳定、握玩具和发声',
  sixMonths: 'Movement / Cognitive / Language · 翻身、手撑坐、够取和轮流发声',
  earlyFood: 'Exclusive breastfeeding / Complementary feeding · 开始添加辅食与餐次',
  cues: 'Birth to 5 months / 6 to 23 months · 饥饿和饱足信号',
  earlyCare: '满月健康管理及婴幼儿健康管理随访时间',
  sleep: 'Recommendations · Infants / Children 1–2 years of age',
  milk: '建议每日食物量参照 · 餐次安排、母乳喂养、奶及奶制品',
  vaccine: '9 月龄、18 月龄及 2 岁列，乙脑和甲肝按疫苗类型核对',
  food: '第 4 页 §3.3、3.7 · 饥饱反应与进餐安全',
  connect: '第 1 页 A1 · 6～18 月龄的藏找和日常交流',
  separate: 'How to handle separation anxiety · 告别和重逢',
  emergency: '拨打急救电话的适用场景',
  nhc: '第 33 页 · 婴幼儿健康管理第 1 段随访节点',
  bj: '第 7 页 · 儿童健康管理服务内容',
  fall: '居家防跌倒 · 地面和窗户防护',
  safe: 'Safety latches and locks / Anchors · 锁具及固定家具',
  nine: 'Movement / Language / Social · 坐稳、换手、叫名回应和藏猫猫',
  one: 'Language/Communication and Movement · 挥手与扶走',
  fifteen: 'Language/Communication · 指向想要的物品',
  half: 'Cognitive and Language · 互动与指认',
  two: 'Language/Communication · 词语组合',
}
for (const [key, s] of Object.entries(sources)) s.locator = locators[key]
export function usable(r: (typeof sources)[string], day: string, strict = false) {
  return !!(
    r?.valid &&
    r.locator &&
    r.version &&
    r.checked &&
    r.reviewBy &&
    (!day || r.reviewBy >= day) &&
    r.withdrawnVersion !== r.version &&
    ((r.status === 'approved' && r.reviewer) || (!strict && r.status === 'pending'))
  )
}
export type Actions = Record<
  string,
  {
    hidden?: boolean
    doneDay?: string
    done?: boolean
    until?: string
    owner?: string
  }
>
export type Card = {
  id: string
  title: string
  body: string
  reason: string
  kind: string
  refs: (typeof sources)[string][]
  owner?: string
  tip?: string
  basis?: string
}
export const warning =
  '如果宝宝生病、能力退步或出现异常，请尽快联系儿科医生。遇到呼吸困难、意识异常等紧急情况，请立即联系当地急救服务。'
export function plan(
  m: number,
  f: Facts,
  region: string,
  actions: Actions = {},
  library = sources,
  day = '',
) {
  const items: Card[] = [],
    hidden: Card[] = [],
    paused: Card[] = [],
    finished: Card[] = []
  const ref = m < 12 ? 'nine' : m < 15 ? 'one' : m < 18 ? 'fifteen' : m < 24 ? 'half' : 'two'
  const adult = f.carer || '家人',
    time = f.minutes || 5
  function make(
    id: string,
    kind: string,
    title: string,
    body: string,
    reason: string,
    keys: string[],
  ): Card | null {
    if (!Number.isInteger(m) || m < 1 || m > 24) return null
    const refs = keys.map((k) => library[k])
    if (
      !refs.every(
        (r) =>
          usable(r, day) &&
          r.name &&
          r.region &&
          r.range &&
          r.checked &&
          r.url?.startsWith('https://') &&
          r.from <= m &&
          m <= r.to,
      )
    )
      return null
    return { id, title, kind, body, reason, refs, owner: actions[id]?.owner }
  }
  function add(...args: Parameters<typeof make>) {
    const c = make(...args)
    if (!c) return
    const a = actions[c.id]
    if (a?.hidden) hidden.push(c)
    else if (a?.done) finished.push(c)
    else if (day && a?.until && a.until > day) paused.push(c)
    else items.push(c)
  }
  const stage = infancy[m - 1]
  if (stage && Number.isInteger(m)) {
    const reason = infantNote(stage, m)
    const refs = [stage.source]
    add('infantMove' + m, '动作', stage.move[1], stage.move[2], reason, refs)
    add('infantHands' + m, '认知', stage.hands[1], stage.hands[2], reason, refs)
    add('infantTalk' + m, '沟通', stage.talk[1], stage.talk[2], reason, refs)
    for (const item of items) item.basis = '阶段参考'
    const play = f.risk ? null : make('play', '陪玩', stage.talk[1], stage.talk[2], reason, refs)
    return {
      items,
      play,
      hidden,
      paused,
      finished,
      carer: f.carer,
      locked: !!f.locked,
      alert: f.risk ? warning : '',
    }
  }
  if (f.drawer && !f.locked)
    add(
      'drawer',
      '安全',
      '给常翻的抽屉装上安全锁',
      '先把药品、清洁剂和尖锐物放到宝宝够不到的上锁处。装好抽屉锁后，轻拉确认锁紧。',
      '你记录了宝宝爱翻抽屉，还没有确认已装锁。',
      ['safe'],
    )
  if (f.walk && !f.safeHome)
    add(
      'walk',
      '安全',
      '沿着沙发，清出一条扶走路线',
      '蹲到宝宝的高度，移走地上的电线和玩具，铺平地垫。确认旁边的高柜已固定，大人全程在旁。',
      '你观察到宝宝开始扶走，原本够不到的地方也要重新检查。',
      ['fall', 'safe'],
    )
  if (!f.walk && !f.safeHome && (f.stand || f.crawl))
    add(
      f.stand ? 'stand' : 'crawl',
      '安全',
      f.stand ? '看看宝宝扶着的家具稳不稳' : '沿宝宝爬过的路线检查地面',
      f.stand
        ? '检查常扶的柜子是否固定，收起旁边的电线，大人在旁看护。'
        : '沿着宝宝活动的路线收好电线和散落的玩具，铺平地垫。',
      f.stand
        ? '你记录了宝宝已经会扶站，能摸到的位置变高了。'
        : '你记录了宝宝开始爬行，检查范围跟着活动路线走。',
      ['fall', 'safe'],
    )
  if (f.appetite)
    add(
      'appetite',
      '吃饭',
      '下一餐，留意宝宝什么时候想停',
      '吃饭时留意主动张口、转头等反应。宝宝不想继续就停一停，把你看到的告诉接班的家人。',
      '你记录了最近吃饭积极性下降。这里只回应宝宝的饥饱信号，不判断变化的原因。',
      ['food'],
    )
  if (f.goodbye)
    add(
      'goodbye',
      '情绪',
      '换人带之前，认真说声再见',
      '交给熟悉的照护人，先一起玩一小会儿。离开时简短地说再见，回来后主动打招呼。',
      '你提到分开时宝宝会哭。试试让告别变得熟悉和可预期。',
      ['separate'],
    )
  if (f.echo)
    add(
      'echo',
      '沟通',
      '接住宝宝的声音，轮流说一句',
      '面对面重复宝宝刚发出的声音，停下来等一等。顺着宝宝的视线，说出眼前物品的名字。',
      '你记录了宝宝爱模仿发音，可以把模仿变成一来一回的交流。',
      [m <= 18 ? 'connect' : ref],
    )
  if (f.point)
    add(
      'point',
      '沟通',
      '跟着小手，叫出东西的名字',
      '顺着手指看过去，用一句短话说出物品名。停一下，等宝宝用目光、动作或声音接话。',
      '你观察到宝宝会指东西，可以顺势把动作和词连起来。',
      [m <= 18 ? 'connect' : ref],
    )
  if (f.selfFeed && !f.appetite)
    add(
      'selfFeed',
      '吃饭',
      '把下一口的节奏交给宝宝',
      '全程在旁照看，宝宝想尝试时给予协助。留意张口、转头等信号，停下来等回应，不追着喂。',
      '你记录了宝宝想自己吃饭，家里可以先统一怎样回应饥饱信号。',
      ['food'],
    )
  if (f.find && m <= 18)
    add(
      'find',
      '认知',
      '藏起自己的脸，等宝宝来找',
      '面对面用手挡住自己的脸，稍停再露出来。看看宝宝在等什么，跟着反应再来一轮。',
      '你记录了宝宝喜欢藏找游戏，先用自己的脸就能玩。',
      ['connect'],
    )
  const node = [12, 18, 24].find((x) => x >= m)
  if (node && region === 'cn' && m >= node - 1 && !(node === 12 && f.check12)) {
    const label = node === 12 ? '周岁' : node + ' 月龄'
    if (m === node)
      add(
        'visit' + node,
        '保健',
        '带上问题去做' + label + '体检',
        '联系社区卫生服务中心或乡镇卫生院，带上近期喂养、活动和睡眠记录，请医生一起看。',
        m + ' 月龄是规范中的随访节点。时间和项目听当地儿保安排。',
        ['nhc', 'bj'],
      )
    else if (node !== 12 || !f.booked)
      add(
        'prep' + node,
        '保健',
        '提前问问' + label + '体检安排',
        '联系社区儿保，问清预约方式和要带的材料。顺手记下想问医生的喂养、睡眠问题。',
        '下个月进入 ' + node + ' 月龄随访节点。提前联系是方便家里安排时间的建议。',
        ['nhc', 'bj'],
      )
  }
  if (m === 13 && region === 'cn' && !f.check12 && !actions.visit12?.done)
    add(
      'review12',
      '保健',
      '翻翻手册，核对周岁儿保记录',
      '看看手册里有没有 12 月龄随访记录。有的话把医生交代的事告诉其他照护人。如果没找到，联系社区儿保确认。',
      '刚过周岁，还未记录上一节点的随访情况。这里只回看 12 月龄随访，没有新增体检要求。',
      ['nhc', 'bj'],
    )
  if (m >= 11 && m <= 13 && !f.selfFeed && !f.appetite) {
    const meal =
      m === 11
        ? [
            '和家人说好，怎样看出宝宝吃饱了',
            '下一餐留意宝宝什么时候主动张口、什么时候转头。停一停看回应，把观察告诉下一位照护人。',
          ]
        : m === 12
          ? [
              '一起吃饭时，等宝宝表达还要不要',
              '选一顿家人都在的饭，安静陪在旁边，留意饥饱信号。宝宝不想继续就先停下，不强迫。',
            ]
          : [
              '让宝宝试着自己吃，大人从旁帮忙',
              '用宝宝已经熟悉的方式进餐。愿意自己尝试时让宝宝参与，大人全程照看，按需要帮忙。',
            ]
    add(
      m === 13 ? 'mealTry' : 'mealSignals',
      '吃饭',
      meal[0],
      meal[1],
      '周岁前后可以和照护人一起练习回应饥饱信号。这里沿用辅食期原则，没有本月必须完成的进度。',
      ['food'],
    )
  }
  const activity =
    m < 12
      ? [
          '留意宝宝怎样回应你的声音',
          '面对面学一声宝宝的咿呀声，停下来等一等。留意宝宝会不会看向你、笑或再发声。',
        ]
      : m < 15
        ? ['挥挥手，和宝宝说再见', '出门时边说“再见”边挥手，等一等，看看宝宝会怎样回应。不用拉着小手练习。']
        : m < 18
          ? ['看看宝宝怎样表达想要', '留意宝宝会不会指向喜欢的东西。跟着目光说出物品名字，给宝宝回应的时间。']
          : m < 24
            ? ['一起指认熟悉的东西', '说出身边物品的名字，停一停，看看宝宝会指向什么。']
            : ['听听宝宝怎样把词连起来', '听宝宝怎样表达想法，顺着话题把词说成短句，不要求跟读。']
  if (m === 11 && !f.wave && !f.goodbye && !f.echo && !f.point)
    add(
      'byePrep',
      '沟通',
      '出门时挥挥手，等宝宝回应',
      '离开前向宝宝挥手说“再见”。等一等，看看宝宝会看你、发声还是挥手，不拉着小手练习。',
      '快满一岁了，借日常告别观察手势和回应，不要求已经会挥手。',
      ['one'],
    )
  else if (m === 13 && !f.wave && !f.point && !f.echo)
    add(
      'lookTogether',
      '沟通',
      '顺着宝宝的目光聊一聊',
      '宝宝看向熟悉的物品时，说出它的名字，留出回应的时间。可以用目光或动作交流。',
      '延续周岁阶段的共同注意活动，不要求说出指定词语。',
      ['one'],
    )
  else if (f.wave && (ref === 'one' || m === 11))
    add(
      'gesture',
      '观察',
      '从挥手再见，聊到眼前的东西',
      '回应宝宝的挥手，再指一指门口熟悉的东西，说出它的名字。等宝宝看看、指指或发声。',
      '你记录了宝宝会挥手，试着把日常手势和语言连起来。',
      ['one'],
    )
  else if (!((f.echo && m < 12) || (f.goodbye && m >= 12 && m < 15)))
    add(
      'watch' + ref,
      '观察',
      activity[0],
      activity[1],
      '参考' + library[ref]?.range + '。只记录自然反应，个体节奏不同，不作达标判断。',
      [ref],
    )
  if (region === 'cn' && node && node > m + 1 && m !== 13)
    add(
      'questions' + node,
      '保健',
      '记下下次儿保想问的问题',
      '把最近一次喂养或睡眠变化写在保健手册里。下次随访时可以问问医生。',
      '规范中的下一随访节点为 ' + node + ' 月龄，具体安排请咨询当地机构。',
      ['nhc', 'bj'],
    )
  if (m >= 11 && m <= 13 && !f.find)
    add(
      'search',
      '认知',
      '用双手玩一轮藏猫猫',
      '面对宝宝遮住自己的脸，等一下再露出来。顺着宝宝的反应决定是否再来一次。',
      '6～18 月龄的互动选择，观察宝宝怎样期待和寻找。',
      ['connect'],
    )
  if (!f.walk && !f.safeHome && !f.stand && !f.crawl)
    add(
      'floor',
      '安全',
      '蹲下来，看看宝宝眼里的家',
      '把地上的电线、玩具收好，铺平卷边的地垫。窗边不放可攀爬的椅子。',
      '这是儿童活动区的通用检查，不预设宝宝已经会走。',
      ['fall'],
    )
  if (!f.safeHome)
    add(
      'window',
      '安全',
      '检查窗户的限位与防护',
      '检查窗户限位器或护栏，确保紧急时成人可以逃生。把能攀爬的家具搬离窗边。',
      '适用于家有幼儿的环境检查。',
      ['fall'],
    )
  // 真实环境风险优先，其次保留当前儿保节点，其他按观察和阶段排序。
  const score = (t: Card) =>
    ['drawer', 'walk', 'stand', 'crawl'].includes(t.id) ? 0 : t.id.startsWith('visit') ? 1 : 2
  items.sort((a, b) => score(a) - score(b))
  const priorities = [
    'drawer',
    'walk',
    'stand',
    'crawl',
    'appetite',
    'goodbye',
    'echo',
    'point',
    'selfFeed',
    'find',
    'gesture',
  ]
  for (const t of items) {
    t.basis = priorities.includes(t.id)
      ? '家庭记录'
      : t.kind === '保健'
        ? '儿保节点'
        : t.kind === '安全'
          ? '常规检查'
          : '阶段参考'
  }
  const game = f.book
    ? ['绘本里找一找', '选一页熟悉的画面，指着图说出名字，等宝宝回应。再跟着宝宝的目光换一幅图。']
    : f.echo
      ? ['声音接力', '先学宝宝的声音，再停下来等回应。轮到宝宝时，用微笑回应每一次尝试。']
      : f.goodbye
        ? ['挥手又见面', '面对宝宝挥挥手，轻声说再见，再笑着打招呼。全程留在宝宝看得见的地方。']
        : f.point
          ? ['你指我说', '顺着宝宝手指的方向，说出那件东西的名字。等宝宝再看向你，一起找下一件。']
          : f.wave
            ? ['挥手问好', '面对面慢慢挥手，说一声你好，停下来等宝宝回应。']
            : m < 12
              ? ['小脸藏猫猫', '面对宝宝，用双手遮住自己的脸，慢慢移开说“找到啦”。等一等，看看宝宝怎样回应。']
              : m === 13
                ? ['家里找一找', '跟着宝宝的目光，指指熟悉的东西，慢慢说出名字，留出回应的时间。']
                : m < 15
                  ? ['你拍一，我拍一', '面对面轻轻拍手，停下等宝宝回应。跟着宝宝的节奏再拍一次。']
                  : ['跟着宝宝说一说', '看看宝宝正看什么，指着说出名字。模仿宝宝的声音，停一停，等宝宝接话。']
  const extra = time > 5 ? ' 还有兴致的话，再学一学宝宝刚才的表情，轮流回应。' : ' 只玩一小轮，不催宝宝模仿。'
  const play = f.risk
    ? null
    : make(
        'play',
        '陪玩',
        game[0],
        adult + '陪玩，最多 ' + time + ' 分钟。' + game[1] + extra + ' 宝宝转头或累了就停。',
        (f.carer ? '由' + adult + '照护。' : '未指定照护人。') +
          (f.minutes ? '今天有 ' + time + ' 分钟。' : '先试 5 分钟。') +
          (f.book
            ? '家里有绘本。'
            : f.echo
              ? '宝宝爱模仿发音，无需道具。'
              : f.goodbye
                ? '用熟悉的告别动作陪玩，无需道具。'
                : '无需道具。') +
          '玩法按参考资料改编，时长由家庭决定。',
        f.goodbye && !f.book && !f.echo ? ['separate', ref] : m <= 18 ? [ref, 'connect'] : [ref],
      )
  return {
    items,
    play,
    hidden,
    paused,
    finished,
    carer: f.carer,
    locked: !!f.locked,
    alert: f.risk ? warning : '',
  }
}
export function delta(before: ReturnType<typeof plan>, after: ReturnType<typeof plan>) {
  const all = (p: typeof before) => [...p.items, ...(p.play ? [p.play] : [])]
  const a = all(before),
    b = all(after)
  return [
    ...b
      .filter((t) => !a.some((u) => u.id === t.id && u.body === t.body))
      .map((t) => ({
        ...t,
        kind: a.some((u) => u.id === t.id) ? '调整' : '新增',
      })),
    ...a
      .filter((t) => !b.some((u) => u.id === t.id))
      .map((t) => ({
        ...t,
        kind: t.id === 'drawer' && after.locked ? '已解决' : '调整',
        reason:
          t.id === 'drawer' && after.locked
            ? '已确认抽屉装锁，不再提醒。'
            : t.id === 'floor' && b.some((c) => c.id === 'walk')
              ? '宝宝开始扶走，通用检查已换成沿途安全检查。'
              : '根据最新记录与月龄，已移出当前计划。',
      })),
  ]
}
