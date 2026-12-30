<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import {
  Smartphone,
  ArrowUp,
  LoaderCircle,
  Copy,
  ArrowLeftRight,
  ShieldCheck,
  UserRound,
  Undo2,
  CalendarDays,
  NotebookPen,
  UsersRound,
  Settings2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Check,
  X,
  ArrowRight,
  Plus,
  BookOpen,
  PenLine,
  Leaf,
  RotateCcw,
  Lightbulb,
  ExternalLink,
  LockKeyhole,
  Sparkles,
  History,
  Printer,
} from 'lucide-vue-next'
import curl from '$elpisCurl'
import Sticker from './Sticker.vue'
import Buddy from './Buddy.vue'
import FactPicker from './FactPicker.vue'
import { monthly, pendingFacts, type Topic } from '../core/months.ts'
import ObservationReview from './ObservationReview.vue'
import MonthGuide from './MonthGuide.vue'
import PhoneShare from './PhoneShare.vue'
import StartFamily from './StartFamily.vue'
import PhoneEntry from './PhoneEntry.vue'
import {
  carers,
  fold,
  warning,
  extract as parseObservation,
  uncertain,
  futureOnly,
  sources,
  labels as factLabels,
} from '../core/guide.ts'
const props = defineProps<{
  sandbox?: {
    home: string
    storage: Storage
    extract: typeof parseObservation
    preview?: number
  }
}>()
const localStorage = props.sandbox?.storage ?? window.localStorage
const sessionStorage = props.sandbox?.storage ?? window.sessionStorage
const extract = props.sandbox?.extract ?? parseObservation
const data = ref<any>(),
  busy = ref(false),
  error = ref(''),
  text = ref(''),
  sheet = ref(''),
  back = ref(''),
  offset = ref(0),
  tab = ref(0)
const draft = ref<any>({}),
  idx = ref<number>(),
  detail = ref<any>(),
  editing = ref(false),
  form = ref<any>({}),
  message = ref(''),
  mode = ref('offline')
const note = ref(''),
  observed = ref(''),
  localRun = ref(false)
const first = '最近开始扶着沙发走，爱翻抽屉，白天奶奶带，今天在家只有十分钟',
  second = '抽屉已装锁，今天由爸爸带，只有五分钟'
const nav = ['月龄计划', '成长记录', '照护简报'],
  labels: Record<string, string> = factLabels
const updating = ref(false),
  review = ref(false),
  changes = ref<any[]>([]),
  updated = ref(false)
const onPhone = !!document.querySelector('meta[name="sprout-phone"]')
const incomingRoom = new URLSearchParams(location.hash.slice(1)).get('pair') || ''
if (onPhone && location.hash) history.replaceState(null, '', location.pathname)
const network = ref<any>({}),
  pin = ref(''),
  pairProblem = ref(''),
  stale = ref(false),
  unreachable = ref(false)
const composing = ref(false)
const admin = computed(() => data.value?.role === 'guardian')
const readonly = computed(() => data.value?.role === 'brief')
// Only a local display preference. A brief-only invitation always keeps its limited view.
const careTools = ref(localStorage.getItem('sproutCareTools') === '1')
const simple = computed(() => !readonly.value && !careTools.value)
function toggleCareTools() {
  careTools.value = !careTools.value
  localStorage.setItem('sproutCareTools', careTools.value ? '1' : '0')
  if (simple.value && tab.value !== 0) go(0)
}
const large = ref(localStorage.sproutLarge === '1'),
  legacy = ref(!!localStorage.sproutKey)
// Old releases stored the migration selection in sproutId alongside sproutKey.
const previousId = legacy.value ? localStorage.sproutId : undefined
const selection = () => (legacy.value ? 'sproutActiveId' : 'sproutId')
const devices = ref<any[]>([]),
  invite = ref(''),
  joinCode = ref(''),
  permission = ref('brief'),
  unclear = ref(false)
const roleName: Record<string, string> = {
  brief: '只读简报',
  carer: '照护人',
  guardian: '监护人',
}
const swap = ref(''),
  minutes = ref<number>(),
  undo = ref<() => void>(),
  connected = ref(navigator.onLine)
const names = (x: any, i: number) => {
  const n = data.value.choices.slice(0, i + 1).filter((f: any) => !f.demo).length
  return x.demo ? '小满' : x.nickname || (n <= 1 ? '宝宝' : '宝宝 ' + n)
}
const displayTime = (ms: number) =>
  new Date(ms).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
const todayDone = computed(() => {
  const f = now.value.facts
  return [
    ...new Set(
      [
        f.locked && '抽屉已装锁',
        f.safeHome && '居家防护已做好',
        f.check12 ? '周岁儿保已完成' : f.booked ? '周岁儿保已预约' : '',
        ...now.value.finished.map((t: any) => t.title),
      ].filter(Boolean),
    ),
  ].slice(0, 3)
})
const family = computed(() => data.value.family),
  now = computed(() => data.value.now),
  month = computed(() => now.value.current.m)
const selected = computed(() => (offset.value === 1 ? data.value.next : now.value))
const sample = computed(() => (now.value.facts.drawer && !now.value.facts.locked ? second : first))
const title = computed(() =>
  readonly.value
    ? '宝宝'
    : names(
        family.value,
        data.value.choices.findIndex((f: any) => f.id === family.value.id),
      ),
)
const entries = computed(() =>
  family.value.entries
    .map((e: any, index: number) => ({ ...e, index }))
    .reverse()
    .sort((a: any, b: any) => b.day.localeCompare(a.day))
    .filter((e: any) => tab.value !== 0 || offset.value >= 0 || e.month === month.value + offset.value),
)
const routine = (c: any) => ['floor', 'window'].includes(c.id)
const guideFacts = computed(() => {
  if (offset.value >= 0) return now.value.facts
  if (!admin.value || !entries.value.length) return {}
  const day = entries.value[0].day
  return fold([...entries.value].reverse(), day)
})
let fromGuide = false
const celebration = ref(0)
type ObservationKey = keyof typeof factLabels
const quickKeys = computed(() => {
  const rows = monthly(month.value, family.value.region, data.value.today, now.value.facts)
  const keys = rows.filter((row) => ['move', 'hands', 'talk'].includes(row.id)).flatMap((row) => row.keys)
  const preferred: ObservationKey[] = [
    'clap',
    'walk',
    'callParent',
    'stand',
    'wave',
    'steps',
    'words',
    'sit',
    'transfer',
    'nameResponse',
  ]
  const ordered = Array.from(new Set([...preferred.filter((k) => keys.includes(k)), ...keys]))
  // Keep today's buttons in place after a tap. Retire skills documented on earlier days.
  const prior = fold(
    family.value.entries.filter((e: any) => e.day < data.value.today),
    data.value.today,
  )
  return ordered.filter((k) => !prior[k] || !now.value.facts[k]).slice(0, 3)
})
const quickNames: Partial<Record<ObservationKey, string>> = {
  limbs: '动手脚',
  nearFace: '手靠脸',
  face: '看人脸',
  headUp: '抬头',
  openHands: '张手',
  smile: '回应笑',
  steadyHead: '头稳',
  grip: '握玩具',
  coo: '咿呀',
  roll: '翻身',
  reach: '够玩具',
  turns: '轮流发声',
  leanSit: '手撑坐',
  walk: '扶着走',
  callParent: '叫家人',
  clap: '拍手',
  transfer: '换手拿',
  nameResponse: '叫名回应',
  independent: '独立走',
  words: '说新词',
  steps: '走几步',
  twoWords: '连说两词',
  bothHands: '双手开盒',
  stack: '叠积木',
  instruction: '听懂指令',
  dress: '伸手穿衣',
}
const localDraft = computed(() => {
  const line = text.value.trim()
  if (
    !line ||
    risk.value ||
    now.value.alert ||
    uncertain(line) ||
    futureOnly(line) ||
    /其实|说错|不对|改成|昨天|上周|之前|前天/.test(line)
  )
    return
  const f = { ...parsedLine.value }
  if (!admin.value) {
    delete f.booked
    delete f.check12
  }
  if (f.risk || !summary(f) || (f.minutes !== undefined && (f.minutes < 1 || f.minutes > 60))) return
  return f
})
const privateLine = computed(
  () =>
    admin.value &&
    !risk.value &&
    !now.value.alert &&
    !localDraft.value &&
    !!text.value.trim() &&
    text.value.trim().length <= 80,
)
function undoLast(message = '已撤销这条记录') {
  if (!admin.value) return
  const {
    revision,
    family: { id, entries },
  } = data.value
  const index = entries.length - 1
  return () => {
    if (data.value.revision !== revision || family.value.id !== id) return toast('记录已更新，请在历史中更正')
    call('remove', { index }, () => {
      updated.value = false
      toast(message)
    })
  }
}
function logObservation(key: ObservationKey) {
  if (
    offset.value ||
    busy.value ||
    review.value ||
    text.value ||
    now.value.alert ||
    now.value.facts[key] === true
  )
    return
  mode.value = 'manual'
  if (!admin.value || ['night', 'booked', 'check12'].includes(key))
    return edit({ [key]: true }, undefined, true)
  call('save', { facts: { [key]: true }, observed: data.value.today, source: 'manual' }, () => {
    updated.value = false
    celebration.value++
    toast('记住啦 · ' + labels[key], undoLast())
  })
}
function commitLine() {
  if (busy.value || !text.value.trim() || offset.value || review.value) return
  if (!localDraft.value && !privateLine.value) return analyze(false)
  const original = text.value
  const payload = localDraft.value
    ? { facts: localDraft.value, source: 'rules' }
    : { facts: {}, note: original.trim(), source: 'manual' }
  call('save', { ...payload, observed: data.value.today }, () => {
    if (text.value === original) text.value = ''
    celebration.value++
    updated.value = false
    toast('note' in payload ? '已存为私有笔记' : '记住啦 · 已更新指南', undoLast())
  })
}
function correctObservation(key: keyof typeof factLabels) {
  const origin = data.value.memory?.origins.find((o: any) => o.key === key)
  if (origin && admin.value) edit(family.value.entries[origin.index].facts, origin.index, true)
}
const changesText = computed(() =>
  changes.value
    .filter((c) => c.kind === '已解决' || c.kind === '新增' || c.id === 'play')
    .map((c) => (c.kind === '已解决' ? '抽屉已锁，不再提醒' : c.id === 'play' ? '陪玩已调整' : c.title))
    .slice(0, 3)
    .join(' · '),
)
const parsedLine = computed(() => extract(text.value))
const risk = computed(() => parsedLine.value.risk)
const negative: Record<string, string> = {
  night: '夜里没醒',
  appetite: '吃饭积极性未下降',
  teeth: '没有在长牙',
  goodbye: '分开时没有哭闹',
  drawer: '不翻抽屉',
  walk: '还没开始扶走',
  locked: '抽屉未上锁',
}
const summary = (f: any, schedule = true) =>
  [
    ...Object.keys(labels)
      .filter((k) => f[k] !== undefined && !(k === 'night' && f.wakes))
      .map((k) => (f[k] ? labels[k] : negative[k] || '否 · ' + labels[k])),
    f.wakes && '夜醒 ' + f.wakes + ' 次',
    schedule && f.carer && (f.temporary ? '今天' : '日常') + f.carer + '带',
    schedule && f.minutes && f.minutes + ' 分钟',
  ]
    .filter(Boolean)
    .join(' · ')
const shortDate = (date: string) => Number(date.slice(5, 7)) + ' 月 ' + Number(date.slice(8)) + ' 日'
const relative = (ago: number) => (ago === 0 ? '今天' : ago === 1 ? '昨天' : ago + ' 天前')
const evidence = computed(() => {
  const key = detail.value?.id
  const keys =
    key === 'play'
      ? ['carer', 'book', 'echo', 'goodbye', 'wave', 'point']
      : key === 'gesture'
        ? ['wave']
        : key === 'drawer'
          ? ['drawer', 'locked']
          : [key]
  return (data.value.memory?.origins || []).filter((o: any) => keys.includes(o.key))
})
function startProfile(profile: any) {
  call('create', { profile }, () => {
    show('')
    go(0)
  })
}
function example() {
  call('example', {}, () => {
    sessionStorage.sproutExample = '1'
    go(0)
  })
}
const fallbackStatus = ref<number>()
const reason = (code: number) =>
  code === 401
    ? '云端鉴权失败'
    : code === 402
      ? '云端额度不足'
      : code === 429
        ? '云端达到使用限额'
        : '云端暂时不可用'
const isQwen = computed(() => data.value?.provider === 'qwen-plus')
const reviewSource = computed(() => {
  if (props.sandbox) return '按规则整理'
  if (mode.value !== 'ai') {
    if (data.value.authBlocked) return '云端鉴权失败，以下由家庭电脑按规则整理'
    if (data.value.billingBlocked) return '云端额度不足，以下由家庭电脑按规则整理'
    return '按规则整理'
  }
  if (fallbackStatus.value) return reason(fallbackStatus.value) + '，已切换本机千问'
  return localRun.value ? '本机千问与规则共同整理' : isQwen.value ? '云端千问整理' : '云端 AI 整理'
})
const hasModel = computed(() => !!(data.value?.model || data.value?.local) && !risk.value && !now.value.alert)
const aiLabel = computed(() =>
  data.value.ai?.model === 'Qwen3-0.6B'
    ? '本机千问'
    : data.value.ai?.model === 'qwen-plus'
      ? '云端千问'
      : 'AI',
)
const lastObservation = computed(() => {
  if (!admin.value || offset.value) return ''
  const item = entries.value.find(
    (e: any) =>
      e.day <= data.value.today && (!e.month || e.month <= month.value) && (summary(e.facts) || e.note),
  )
  if (!item) return ''
  return (
    (item.day === data.value.today ? '今天' : shortDate(item.day)) +
    ' · ' +
    (summary(item.facts).replace('今天', '当天') || '留了一条私有笔记')
  )
})
const inputBox = ref<HTMLTextAreaElement>()
function submitLine() {
  if (busy.value) return
  if (hasModel.value) return show('consent')
  if (text.value.trim()) commitLine()
  else manual()
}
function discardLine() {
  text.value = ''
  inputBox.value?.focus()
}
function resumeDraft() {
  review.value = false
  nextTick(() => inputBox.value?.focus())
}
let lastRetry = () => {},
  timer: number
function toast(s: string, fn?: () => void) {
  undo.value = fn
  message.value = s
  clearTimeout(timer)
  timer = window.setTimeout(() => (message.value = ''), fn ? 6500 : 3000)
}
async function call(op: string, args: any = {}, after?: (v: any) => void) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const startFamily = data.value?.family?.id
  const startRevision = data.value?.revision
  lastRetry =
    args.mode === 'ai' || op === 'personalize'
      ? () => show(args.targetMonth ? 'previewConsent' : 'consent')
      : () => {
          if (
            startFamily === data.value?.family?.id &&
            ((op !== 'save' && op !== 'remove') || startRevision === data.value?.revision)
          )
            call(op, args, after)
          else load()
        }
  try {
    const r = await curl({
      url: '/api/sprout',
      timeout: args.mode === 'ai' ? 55000 : 33000,

      data: {
        op,
        example: sessionStorage.sproutExample === '1',
        id:
          data.value?.family?.id ??
          (op === 'resume' ? (localStorage.getItem(selection()) ?? undefined) : undefined),
        revision: data.value?.revision,
        ...args,
      },
    })
    if (!r.success) {
      const status = r.response?.status
      if ((status === 401 || status === 402) && (args.mode === 'ai' || op === 'personalize')) {
        data.value.billingBlocked = status === 402
        data.value.authBlocked = status === 401
        toast(status === 401 ? '云端密钥未通过验证，仍可使用本机计划' : 'AI 服务余额不足，仍可使用家庭计划')
        if (op === 'analyze' && text.value.trim()) queueMicrotask(() => analyze(false))
        return
      }
      if (status === 503 && (args.host === 'local' || args.fallback === 'local') && op === 'analyze') {
        toast('千问暂不可用，已改用规则整理')
        queueMicrotask(() => analyze(false))
        return
      }
      if (op === 'pairApprove' && status === 410) {
        toast('这组数字已失效或不匹配，请重新核对')
        return
      }
      if (status === 403 && op === 'pairApprove') {
        toast('暂时无法批准连接，请检查权限或稍后再试')
        return
      }
      if (onPhone && op === 'pairStart' && status === 409) {
        queueMicrotask(() => call('resume'))
        return
      }
      if (onPhone && op === 'pairTake' && status === 409) {
        pin.value = ''
        queueMicrotask(() => call('resume'))
        return
      }
      if (onPhone && status === 403 && ['resume', 'read'].includes(op)) {
        expireAccess()
        return
      }
      if (onPhone && ['pairStart', 'pairTake'].includes(op)) {
        if (status === 403 || status === 400) {
          pin.value = ''
          pairProblem.value = '配对已失效，请重新扫码或使用新的配对码。'
        } else if (op === 'pairStart') pairProblem.value = '请确认连接同一 Wi-Fi，电脑已唤醒。稍后再试。'
        return
      }
      if (status === 409 && op === 'init') {
        queueMicrotask(() => call('resume'))
        return
      }
      if (status === 409 && op === 'pairApprove') {
        error.value = '家庭记录有更新，请同步后重新扫码。'
        lastRetry = () => load()
        return
      }
      if (status === 409) {
        error.value = '其他页面已更新，点此重新读取后再提交。'
        lastRetry = () => load()
        return
      }
      if (status === 403 && op === 'create') {
        error.value = '建档需要有效的家庭会话。请允许本站保存 Cookie，重试后再提交。'
        lastRetry = () => load()
        return
      }
      if (status === 403 && op === 'join') {
        toast('邀请码无效、已使用或已过期')
        return
      }
      if (status === 422 && op === 'logout') {
        toast('请先连接另一台监护人设备，保留访问权')
        return
      }
      if (status === 429) {
        error.value = '达到使用限额，请稍后重试或改用手动记录。'
        return
      }
      if (status === 403 && op === 'migrate') {
        toast('找不到对应旧档案，未更改新资料')
        return
      }
      if (
        (status === 403 && !admin.value && op !== 'init') ||
        (status === 403 && ['read', 'resume'].includes(op))
      ) {
        data.value = undefined
        sheet.value = ''
        text.value = ''
        localStorage.removeItem('sproutSession')
        localStorage.removeItem(selection())
        error.value = '访问已失效，点此重新开始。'
        lastRetry = () => load()
        return
      }
      throw Error(
        status === 400
          ? '请检查资料是否在 1～24 月龄内，最多添加 7 位宝宝。'
          : op === 'personalize'
            ? '这次未能生成有依据的计划，已保留原内容。'
            : op === 'analyze'
              ? '这次没能整理，原话已保留。可重试或手动填写。'
              : '暂时无法连接，请重试。',
      )
    }
    const v = r.data
    lastRetry = () => {}
    if (v.family) {
      pin.value = ''
      pairProblem.value = ''
      stale.value = false
      unreachable.value = false
    }
    if (v.family && data.value?.family?.id !== v.family.id) {
      offset.value = 0
      text.value = ''
      review.value = false
      undo.value = undefined
      message.value = ''
      draft.value = {}
      note.value = ''
    }
    if (v.needsProfile) {
      data.value = v
      localStorage.sproutSession = '1'
      localStorage.removeItem(selection())
    }
    if (v.family && !v.family.demo) sessionStorage.removeItem('sproutExample')
    if (v.family && op === 'pairTake') tab.value = v.role === 'brief' ? 2 : 0
    if (v.family && v.role === 'brief') tab.value = 2
    if (v.family && !v.family.demo && location.hash === '#share') queueMicrotask(openShareLink)
    if (v.family) {
      if (
        op === 'read' &&
        v.revision &&
        v.revision === data.value?.revision &&
        v.family.id === data.value.family.id &&
        !after &&
        v.today === data.value.today
      )
        return
      if (op !== 'personalize') {
        changes.value = v.changes || []
        updated.value = op === 'save' || op === 'remove' || (op === 'read' && changes.value.length > 0)
      }
      data.value = v
      localStorage.sproutSession = '1'
      localStorage.setItem(selection(), v.family.id)
    }
    after?.(v)
  } catch (e: any) {
    error.value = e.message || '连接失败，请重试'
  } finally {
    busy.value = false
  }
}
function openShareLink() {
  if (!data.value?.family || location.hash !== '#share' || onPhone || !data.value || busy.value) return
  history.replaceState(null, '', location.pathname)
  manage(true)
}
function load() {
  if (onPhone && !localStorage.sproutSession) return startPair(incomingRoom)
  return call(localStorage.sproutSession ? 'resume' : 'init', {}, () => {
    sheet.value = ''
    review.value = false
    if (props.sandbox?.preview && family.value?.demo) offset.value = props.sandbox.preview - month.value
  })
}
function outside(e: PointerEvent) {
  if (!(e.target as HTMLElement)?.closest('.composer, .capture')) composing.value = false
}
function openSwap() {
  swap.value = now.value.facts.carer || ''
  minutes.value = now.value.facts.minutes
  show('swap')
}
function saveSwap() {
  if (!swap.value) return
  call('save', { facts: { carer: swap.value, temporary: true, minutes: minutes.value } }, () => {
    show('')
    toast('今天由' + swap.value + '带，明天恢复日常安排', undoLast('已撤销这次安排'))
  })
}
function manage(openPhone = false) {
  if (props.sandbox) return show('demoShare')
  invite.value = ''
  joinCode.value = ''
  if (!admin.value) {
    show('members')
    return
  }
  call('devices', {}, (v) => {
    devices.value = v.devices
    network.value = v.network || {}
    data.value.sharing = !!network.value.room
    if (openPhone && !network.value.room) toast('手机共享尚未启动，请查看手机连接说明')
    show(openPhone && network.value.room ? 'phone' : 'members')
  })
}
function approve(request: any) {
  call('pairApprove', request, () => {
    network.value = {}
    show('')
    toast('已允许连接 · ' + roleName[request.role])
  })
}
function startPair(room = '') {
  pairProblem.value = ''
  pin.value = ''
  return call('pairStart', { room }, (v) => (pin.value = v.pin))
}
function expireAccess() {
  data.value = undefined
  sheet.value = ''
  text.value = ''
  pin.value = ''
  network.value = {}
  invite.value = ''
  draft.value = {}
  note.value = ''
  review.value = false
  devices.value = []
  detail.value = undefined
  error.value = ''
  message.value = ''
  undo.value = undefined
  localStorage.removeItem('sproutSession')
  localStorage.removeItem(selection())
  if (onPhone) pairProblem.value = '此设备的访问已过期或被撤销。需要家人重新确认。'
  else {
    error.value = '访问已失效，点此重新开始。'
    lastRetry = () => load()
  }
}
function grant(recovery = false) {
  invite.value = ''
  call('invite', { role: recovery ? 'guardian' : permission.value, recovery }, (v) => {
    invite.value = v.code
    devices.value.unshift({ ...v, scope: family.value.id, pending: true })
  })
}
async function copyCode() {
  try {
    await navigator.clipboard.writeText(invite.value)
    toast('已复制，请只交给可信家人')
  } catch {
    toast('请长按邀请码复制')
  }
}
function join() {
  call('join', { code: joinCode.value.trim() }, () => {
    joinCode.value = ''
    viewTab(readonly.value ? 2 : 0)
    toast('已连接家庭')
  })
}
function leave() {
  call('logout', {}, () => {
    localStorage.removeItem('sproutSession')
    localStorage.removeItem(selection())
    location.reload()
  })
}
function migrate() {
  call('migrate', { legacy: localStorage.sproutKey, previous: previousId, confirm: true }, () => {
    localStorage.removeItem('sproutKey')
    localStorage.removeItem('sproutActiveId')
    localStorage.sproutId = family.value.id
    legacy.value = false
    viewTab(0)
    toast('旧档案已迁移')
  })
}
watch(large, (x) => (localStorage.sproutLarge = x ? '1' : '0'))
watch(sheet, async () => {
  await nextTick()
  document.querySelector('.modal')?.scrollTo(0, 0)
})
function show(s: string) {
  error.value = ''
  back.value = ''
  sheet.value = s
}
function close() {
  if (sheet.value === 'members') {
    invite.value = ''
    joinCode.value = ''
  }
  sheet.value = back.value
  back.value = ''
  error.value = ''
}
function go(t: number) {
  composing.value = false
  if (readonly.value) t = 2
  review.value = false
  tab.value = t
  offset.value = 0
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function shift(n: number) {
  if (busy.value || (!simple.value && (review.value || text.value.trim()))) {
    toast(busy.value ? '正在处理，请稍候' : '请先确认这条变化，或返回修改')
    return
  }
  offset.value = n === 0 ? 0 : Math.max(1 - month.value, Math.min(24 - month.value, n))
}
function explain(c: any) {
  detail.value = c
  back.value = sheet.value
  sheet.value = 'detail'
}
function edit(f: any = {}, i?: number, guide = false) {
  fromGuide = guide
  note.value = i === undefined ? '' : family.value.entries[i].note || ''
  if (i !== undefined) mode.value = 'manual'
  observed.value = i === undefined ? data.value.today : family.value.entries[i].day
  draft.value = { ...f }
  idx.value = i
  show('edit')
}
function manual() {
  mode.value = 'manual'
  edit()
}
function analyze(ai = false, local = false) {
  note.value = ''
  fallbackStatus.value = undefined
  localRun.value = ai && local
  observed.value = data.value.today
  if (!text.value.trim() && ai) return personalize()
  if (!text.value.trim() && !family.value.demo) return manual()
  if (!text.value.trim()) text.value = sample.value
  if (risk.value) ai = false
  mode.value = ai ? 'ai' : 'offline'
  show('')
  call(
    'analyze',
    {
      text: text.value,
      mode: mode.value,
      consent: ai,
      host: localRun.value ? 'local' : data.value.model,
      fallback: !localRun.value && data.value.local ? 'local' : undefined,
    },
    (v) => {
      mode.value = v.usedAI || (props.sandbox && v.simulation) ? 'ai' : 'offline'
      fallbackStatus.value = v.fallback
      if (v.fallback) localRun.value = true
      idx.value = undefined
      const local = extract(text.value)
      const conflict = !!(
        v.usedAI &&
        local.carer &&
        (v.facts.carer !== local.carer || local.temporary !== v.facts.temporary)
      )
      unclear.value = conflict || uncertain(text.value) || /说错|不对|改成|其实|临时换/.test(text.value)
      if (conflict) {
        delete v.facts.carer
        delete v.facts.temporary
      }
      if (v.usedAI && local.walk === false && v.facts.walk !== false) {
        unclear.value = true
        v.facts.walk = false
      }
      if (!admin.value) {
        delete v.facts.booked
        delete v.facts.check12
      }
      draft.value = v.facts
      if (!Object.keys(v.facts).length || v.facts.risk || unclear.value) {
        edit(v.facts)
      } else review.value = true
    },
  )
}
function pendingLine(topic: Topic) {
  return summary(pendingFacts(topic, draft.value))
}
const monthlyPlan = computed(() => data.value?.plans?.[month.value + offset.value])
const focusStep = computed(() => monthlyPlan.value?.[monthlyPlan.value.focus])
function previewPlan() {
  if (
    busy.value ||
    offset.value <= 0 ||
    !admin.value ||
    !data.value.model ||
    review.value ||
    text.value.trim()
  )
    return
  show('')
  updating.value = true
  const targetMonth = month.value + offset.value
  return call('personalize', { mode: 'ai', consent: true, host: data.value.model, targetMonth }, () => {
    toast(targetMonth + ' 月龄计划已生成，本月记录不变')
  }).finally(() => {
    updating.value = false
  })
}
const guideResult = ref<HTMLElement>()
function adviceSignature() {
  if (monthlyPlan.value) return JSON.stringify(monthlyPlan.value)
  if (!data.value.ai) return ''
  return JSON.stringify([
    data.value.ai.handoff,
    now.value.items.some((card: { tip?: string }) => card.tip) ? null : now.value.play?.tip,
    ...now.value.items.map((card: { id: string; tip?: string }) => [card.id, card.tip]),
  ])
}
function personalize() {
  if (busy.value) return
  show('')
  const previous = adviceSignature()
  updating.value = true
  return call(
    'personalize',
    {
      consent: true,
      mode: 'ai',
      host: localRun.value ? 'local' : data.value.model,
      fallback: !localRun.value && data.value.local ? 'local' : undefined,
    },
    () => {
      composing.value = false
      const code = data.value.ai?.fallback || fallbackStatus.value
      updating.value = false
      const same = previous === adviceSignature()
      toast(
        code
          ? reason(code) + '，已由本机千问更新计划'
          : same
            ? '已重新核对，本月建议和上次相同'
            : 'AI 建议已显示在月龄指南里',
      )
      nextTick(() => {
        const el = guideResult.value
        if (
          el &&
          (el.getBoundingClientRect().bottom > window.innerHeight * 0.65 ||
            el.getBoundingClientRect().top < 0)
        )
          el.closest('.month-guide')?.scrollIntoView({ block: 'start' })
      })
    },
  ).finally(() => {
    updating.value = false
  })
}
function adjustDraft() {
  show('edit')
}
function save() {
  const facts = { ...draft.value }
  if (!facts.night || !facts.wakes) delete facts.wakes
  else {
    facts.wakes = String(facts.wakes)
      .replace(/[-到至~～]/g, '–')
      .trim()
    const [a, b] = facts.wakes.split('–').map(Number)
    if (!/^[1-9]\d?(?:–[1-9]\d?)?$/.test(facts.wakes) || a > 20 || (b && (b <= a || b > 20))) {
      toast('次数可填 1～20 或范围，如 2–3')
      return
    }
  }
  if (facts.minutes === '' || facts.minutes == null) delete facts.minutes
  if (
    facts.minutes !== undefined &&
    (!Number.isInteger(facts.minutes) || facts.minutes < 1 || facts.minutes > 60)
  ) {
    toast('请填 1～60 之间的整数分钟')
    return
  }
  if (!facts.carer) {
    delete facts.carer
    delete facts.temporary
  }
  if (facts.temporary === undefined && facts.carer) facts.temporary = false
  if (!admin.value && facts.risk === false) {
    toast('请由监护人核对健康担忧')
    return
  }
  if (note.value && extract(note.value).risk && !facts.risk) {
    toast('请先核对健康或安全担忧')
    return
  }
  if (!note.value.trim() && !Object.values(facts).some((v) => v !== undefined)) {
    toast('请至少选一项事实')
    return
  }
  const inGuide = fromGuide && sheet.value === 'edit' && tab.value === 0 && !offset.value
  const generate = idx.value === undefined && mode.value === 'ai' && !facts.risk
  call(
    'save',
    {
      facts,
      note: note.value.trim() || undefined,
      index: idx.value,
      observed: observed.value,
      source: mode.value === 'offline' ? 'rules' : mode.value,
    },
    () => {
      note.value = ''
      if (idx.value === undefined) text.value = ''
      if (inGuide) {
        updated.value = false
        toast(idx.value === undefined ? '已记下，指南已更新' : '已更正，指南已更新')
      } else {
        go(0)
        if (simple.value && !generate && !changes.value.length) toast('已保存，指南已更新')
      }
      show('')
      if (!now.value.alert && !facts.risk) celebration.value++
      if (generate && !now.value.alert) queueMicrotask(personalize)
    },
  )
}
function change(t: any, action: string, owner?: string) {
  call('action', { task: t.id, action, owner }, () => {
    show('')
    toast(
      action === 'hide'
        ? family.value.actions[t.id]?.hidden
          ? '已收起，不再推荐'
          : '已恢复推荐'
        : action === 'pause'
          ? '已更新提醒时间'
          : action === 'assign'
            ? '分工已更新'
            : family.value.actions[t.id]?.done
              ? '已标为处理完'
              : '已恢复待办',
      admin.value && action !== 'assign' ? () => change(t, action) : undefined,
    )
  })
}
function setup(create = false) {
  if (!admin.value) {
    manage()
    return
  }
  review.value = false
  editing.value = create
  form.value = create
    ? { region: 'cn', date: false }
    : {
        nickname: family.value.nickname,
        region: family.value.region,
        months: family.value.months,
        birth: family.value.birth,
        date: !!family.value.birth,
      }
  show('profile')
}
function updateProfile() {
  const p = form.value
  if (p.nickname && !/^[一-龥a-zA-Z0-9 ]{1,8}$/.test(p.nickname)) {
    toast('小名支持 8 个以内的汉字、字母或数字')
    return
  }
  if (!p.date && (!Number.isInteger(p.months) || p.months < 1 || p.months > 24)) {
    toast('请填写 1～24 月龄')
    return
  }
  if (p.date && !p.birth) {
    toast('请选择出生日期')
    return
  }
  call(
    editing.value ? 'create' : 'profile',
    {
      profile: {
        nickname: p.nickname,
        region: p.region,
        ...(p.date ? { birth: p.birth } : { months: p.months }),
      },
    },
    () => {
      text.value = ''
      show('')
      go(0)
    },
  )
}
function switchFamily(id: string) {
  call('read', { id }, () => {
    text.value = ''
    show('')
    go(0)
  })
}
let startX = 0,
  startY = 0
function startSwipe(e: TouchEvent) {
  startX = (e.target as HTMLElement).closest('.age-track, .capture, button') ? NaN : e.touches[0].clientX
  startY = e.touches[0].clientY
}
function viewTab(t: number) {
  show('')
  go(t)
}
function swipe(e: TouchEvent) {
  let t = e.changedTouches[0],
    dx = startX - t.clientX
  if (Math.abs(dx) > 48 && Math.abs(startY - t.clientY) < 45) shift(offset.value + Math.sign(dx))
}
function escape(e: KeyboardEvent) {
  if (e.key === 'Escape' && !busy.value) close()
}
function clearAll() {
  call('clear', {}, () => {
    localStorage.removeItem('sproutSession')
    localStorage.removeItem(selection())
    if (props.sandbox)
      location.assign(location.pathname + (document.documentElement.lang === 'en' ? '?lang=en' : ''))
    else window.location.reload()
  })
}
function printBrief() {
  window.print()
}
let tick: number,
  linkTimer: number,
  probing = false,
  lastProbe = 0
function reconnect() {
  connected.value = navigator.onLine
  if (connected.value) {
    lastProbe = 0
    syncPhone()
  }
}
async function syncPhone() {
  if (document.hidden || probing || busy.value || !connected.value) return
  if (pin.value && !data.value && !pairProblem.value) {
    return call('pairTake', {}, (v) => {
      if (v.family) toast('已连接家庭 · ' + roleName[v.role])
    })
  }
  if (!data.value?.family || (!onPhone && !data.value.sharing) || Date.now() - lastProbe < 3200) return
  lastProbe = Date.now()
  if (Date.now() >= data.value.expires) {
    expireAccess()
    return
  }
  const start = data.value
  probing = true
  try {
    const r = await curl({
      url: '/api/sprout',
      timeout: 4500,
      data: { op: 'pulse', revision: start.revision },
    })
    if (start !== data.value || busy.value) return
    if (r.response?.status === 403) {
      expireAccess()
      return
    }
    unreachable.value = !r.success
    if (!r.success) return
    if (r.data.changed || r.data.day !== start.today) {
      if (sheet.value || review.value || text.value || error.value) {
        stale.value = true
        return
      }
      await call('read', {}, () => toast('已同步家人的更新'))
    }
  } finally {
    probing = false
  }
}
function refresh() {
  if (onPhone || data.value?.sharing) {
    lastProbe = 0
    syncPhone()
    return
  }
  if (!data.value?.family || busy.value) return
  if (Date.now() >= data.value.expires) {
    location.reload()
    return
  }
  if (!connected.value || document.hidden || error.value || sheet.value || text.value || review.value) return
  if (
    !admin.value ||
    tab.value === 2 ||
    data.value.choices.length > 1 ||
    new Date().toLocaleDateString('sv-SE') !== data.value.today
  )
    call('read')
}
onMounted(() => {
  window.addEventListener('hashchange', openShareLink)
  window.addEventListener('online', reconnect)
  window.addEventListener('offline', reconnect)
  tick = window.setInterval(refresh, 30000)
  linkTimer = window.setInterval(syncPhone, 1200)
  document.addEventListener('visibilitychange', refresh)
  load()
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
})
onUnmounted(() => {
  clearInterval(tick)
  clearInterval(linkTimer)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('visibilitychange', refresh)
  window.removeEventListener('hashchange', openShareLink)
  window.removeEventListener('online', reconnect)
  window.removeEventListener('offline', reconnect)
  document.removeEventListener('keydown', escape)
})
</script>
<template>
  <div v-if="error" class="error" role="alert">
    <button @click="lastRetry">{{ error }} <RotateCcw /> 重试</button
    ><button v-if="text" @click="manual()">手动填写</button
    ><button v-if="data" aria-label="忽略错误" @click="error = ''">
      <X />
    </button>
  </div>
  <div v-if="message" class="toast" role="status">
    {{ message }}<button v-if="undo" @click="undo"><Undo2 />撤销</button>
  </div>
  <template v-if="data">
    <StartFamily
      v-if="data.needsProfile"
      :home="sandbox?.home"
      :busy="busy"
      :legacy="legacy"
      @create="startProfile"
      @example="example"
      @join="
        (code: string) => {
          joinCode = code
          join()
        }
      "
      @migrate="show('migrate')"
    />
    <template v-else>
      <header>
        <div class="wrap top" :class="{ simple }">
          <a v-if="sandbox" class="brand" :href="sandbox.home"><img src="../public/seed.svg" alt="" />小芽</a>
          <button v-else class="brand" @click="go(0)"><img src="../public/seed.svg" alt="" />小芽</button>
          <nav v-if="!readonly && careTools">
            <button
              v-for="(n, i) in nav"
              v-show="admin || i !== 1"
              :key="n"
              :class="{ active: tab === i }"
              @click="go(i)"
            >
              <component :is="[CalendarDays, NotebookPen, UsersRound][i]" />{{ n }}
            </button>
          </nav>
          <div class="tools">
            <button class="phoneOpen" v-if="admin" @click="manage(true)" aria-label="手机共享">
              <Smartphone /><span>手机共享</span>
            </button>
            <button v-if="family.demo && admin" :disabled="busy" class="mode" @click="setup(true)">
              <Plus />添加宝宝
            </button>
            <button aria-label="家庭设置" class="family-button" @click="setup()">
              <Settings2 /><span>家庭设置</span>
            </button>
          </div>
        </div>
      </header>
      <main class="wrap" :class="{ simple }">
        <div v-if="connected && unreachable" class="alert">
          暂时连不上家庭服务，正在重试。请检查 Wi-Fi 和电脑是否唤醒。
        </div>
        <button v-if="stale && !sheet" class="note" @click="load">
          家人刚更新了计划，点此同步并保留输入文字 <RotateCcw />
        </button>
        <div v-if="!connected" class="alert">连接已断开，草稿仍在本页。恢复网络后可重试，先别刷新。</div>
        <button
          v-if="legacy && admin && family.demo && data.choices.length === 1"
          class="note row"
          @click="show('migrate')"
        >
          发现旧版访问凭证，查看迁移选项 <ChevronRight />
        </button>
        <section
          v-if="tab === 0"
          class="journey"
          :class="{ preview: offset }"
          @touchstart="startSwipe"
          @touchend="swipe"
        >
          <Buddy
            aria-label="和小芽打招呼"
            v-if="!now.alert && !risk"
            :celebrate="celebration"
            :listening="!!text || review"
          />
          <div class="garden-copy">
            <p v-if="family.demo" class="sample-tag">示例宝宝</p>
            <h1 v-if="offset" aria-live="polite">
              <strong>{{ month + offset }}</strong> 月龄{{ offset > 0 ? '预览' : '回顾' }}
            </h1>
            <h1 v-else :class="{ longName: title.length > 4 }">
              <span>{{ title }}</span>
              <span class="age-words"
                ><strong>{{ month }}</strong> 个月{{
                  now.current.days ? ' ' + now.current.days + ' 天' : '啦'
                }}</span
              >
            </h1>
            <button
              class="last-entry"
              aria-label="查看已确认的记录"
              v-if="admin && !offset && lastObservation && !now.alert"
              :disabled="busy || review || !!text"
              @click="go(1)"
            >
              <History /><span>{{ lastObservation }}</span
              ><ChevronRight />
            </button>
            <p v-else-if="offset" class="garden-hint">
              {{ title }}现在 {{ month }} 个月{{
                review ? ' · 回本月确认' : text.trim() ? ' · 回本月继续输入' : ''
              }}
            </p>
            <p v-else class="garden-hint">
              {{
                now.alert
                  ? '请先查看下方提醒'
                  : month === 11
                    ? '今天学了什么新本领？'
                    : month === 12
                      ? '一岁啦，最近学会了什么？'
                      : '宝宝最近学会了什么？'
              }}
            </p>
          </div>
          <div v-if="!offset && simple" class="capture" :class="{ reviewing: review, writing: !!text }">
            <div v-if="review" class="row">
              <h2>这样记，对吗？</h2>
              <button class="link" :disabled="busy" @click="resumeDraft">返回修改</button>
            </div>
            <ObservationReview
              v-if="review"
              v-model="observed"
              :facts="summary(draft)"
              :text="text"
              :source="reviewSource"
              :dated="false"
              :today="data.today"
              :note="note"
              :ai="mode === 'ai'"
              :busy="busy"
              @adjust="adjustDraft"
              @save="save"
            />
            <template v-else>
              <div class="input-line">
                <Sparkles v-if="hasModel" class="magic" /><PenLine v-else class="magic" />
                <textarea
                  v-model="text"
                  ref="inputBox"
                  aria-label="新变化"
                  :disabled="busy"
                  rows="1"
                  maxlength="300"
                  :placeholder="family.demo ? '试着给示例宝宝记一句…' : '说说今天的小变化…'"
                  @keydown.enter.exact="
                    (e) => {
                      if (!e.isComposing && text.trim()) {
                        e.preventDefault()
                        if (hasModel) show('consent')
                        else if (localDraft) commitLine()
                      }
                    }
                  "
                />
                <button
                  v-if="!text"
                  class="send-line"
                  @click="submitLine"
                  :disabled="busy"
                  :aria-label="hasModel ? (data.ai ? '更新建议' : 'AI 建议') : '手动记录'"
                >
                  <LoaderCircle v-if="busy" class="spinning" />
                  <template v-else-if="hasModel"
                    >{{ data.ai ? '更新建议' : 'AI 建议' }}<ArrowRight
                  /></template>
                  <Plus v-else />
                </button>
              </div>
              <div v-if="localDraft" class="line-preview" aria-live="polite">
                <Check /> 本机识别 · {{ summary(localDraft) }}
              </div>
              <div v-else-if="privateLine" class="line-preview">可存为私有笔记，仅监护人可见。</div>
              <div v-if="text.trim() && !busy && hasModel && data.model" class="permission">
                <template v-if="sandbox">演示时用规则识别，确认后匹配示例计划。</template
                ><template v-else
                  >本次将原话发给{{
                    isQwen ? '云端千问' : data.provider
                  }}，确认后用月龄和成长记忆生成计划。</template
                ><button @click="show('consent')">范围与选项</button>
              </div>
              <div v-if="text" class="line-controls">
                <template v-if="!busy">
                  <button class="discard" aria-label="清空输入" @click="discardLine">
                    <X />
                  </button>
                  <button
                    :class="hasModel ? 'plain-rule' : 'send-line'"
                    :disabled="!text.trim()"
                    @click="commitLine"
                  >
                    {{ localDraft ? '记下来' : privateLine ? '只存原话' : '核对后记录' }}
                  </button>
                  <button
                    v-if="hasModel"
                    class="send-line"
                    :disabled="!text.trim()"
                    @click="analyze(true, !data.model)"
                  >
                    {{ data.model ? '同意本次 AI 整理' : '本机千问整理' }} <ArrowUp />
                  </button>
                </template>
                <span v-else role="status"><LoaderCircle class="spinning" /> 正在整理…</span>
              </div>
            </template>
          </div>
          <div
            v-if="simple && !offset && admin && !review && !text && !now.alert && quickKeys.length"
            class="quick-catch"
          >
            <span>一键记</span>
            <button
              v-for="key in quickKeys"
              :key="key"
              :disabled="busy || now.facts[key] === true"
              :class="{ got: now.facts[key] === true }"
              :aria-label="(now.facts[key] === true ? '已经记下' : '记下') + labels[key]"
              @click="logObservation(key)"
            >
              <Check v-if="now.facts[key] === true" /><Plus v-else />{{ quickNames[key] || labels[key] }}
            </button>
          </div>
        </section>
        <div v-if="now.alert || risk" class="alert">
          {{ warning }}
          <button v-if="admin && now.alert && tab !== 1" class="link" @click="go(1)">查看或更正记录</button>
          <a
            v-if="
              sources.emergency.valid &&
              sources.emergency.status !== 'withdrawn' &&
              sources.emergency.reviewBy >= data.today
            "
            :href="sources.emergency.url"
            target="_blank"
            rel="noreferrer"
            >急救参考 · {{ sources.emergency.region }} · {{ sources.emergency.checked }} 核验</a
          >
        </div>
        <div
          v-if="
            !tab &&
            !offset &&
            (updated || updating) &&
            !(simple && (review || text || now.alert || (!updating && (!changes.length || data.ai))))
          "
          class="notice"
          role="status"
        >
          <button :disabled="!changes.length" @click="show('changes')">
            <component :is="updating ? Sparkles : Check" /><span
              ><b>{{ updating ? '正在生成个性化计划…' : '计划已更新' }}</b
              >{{ updating ? '完成后会直接显示在下方指南里' : changesText || '已重新核对家庭记录' }}</span
            ><ChevronRight v-if="changes.length" />
          </button>
          <button v-if="!updating" aria-label="收起变化" @click="updated = false">
            <X />
          </button>
        </div>
        <div v-if="tab !== 2" class="columns">
          <section class="left">
            <MonthGuide
              v-if="!tab && !now.alert && !risk"
              :key="family.id"
              :month="month + offset"
              :day="data.today"
              :region="family.region"
              :offset="offset"
              :facts="guideFacts"
              :growth="monthlyPlan"
              :pending="!offset && review ? pendingLine : undefined"
              :actions="offset === 0 || offset === 1 ? selected : undefined"
              :current-ids="now.items.map((c: any) => c.id)"
              :can-edit="!busy && !review && !text"
              :admin="admin"
              @shift="shift"
              @record="logObservation"
              @correct="correctObservation"
              @explain="explain"
              @change="change"
            >
              <template #result>
                <div
                  class="preview-growth"
                  v-if="offset > 0 && admin && data.model && !review && !text && !monthlyPlan"
                >
                  <button :disabled="busy" @click="show('previewConsent')">
                    <Sparkles />{{
                      updating ? '正在定制…' : '结合宝宝的记录，生成 ' + (month + offset) + ' 月龄计划'
                    }}<ChevronRight />
                  </button>
                </div>
                <div
                  v-if="monthlyPlan && !review && !updating"
                  class="insight plan-lead"
                  role="status"
                  ref="guideResult"
                >
                  <div class="plan-meta">
                    <button
                      v-if="simple || offset"
                      class="origin"
                      :disabled="!admin || busy"
                      @click="show(offset ? 'previewConsent' : 'consent')"
                    >
                      <Sparkles />{{
                        sandbox
                          ? monthlyPlan.model
                          : monthlyPlan.model === 'qwen-plus'
                            ? '云端千问'
                            : '云端 AI'
                      }}<ChevronDown />
                    </button>
                    <span>{{ text ? '上次计划' : offset ? '预览重点' : '今天先试试' }}</span>
                  </div>
                  <strong>{{ focusStep.action }}</strong>
                  <small class="advice-context">{{
                    focusStep.evidence
                      ? '根据 ' + shortDate(focusStep.evidence.day) + ' 的记录 · ' + focusStep.evidence.label
                      : '依据 ' + (month + offset) + ' 月龄参考 · 暂无相关家庭记录'
                  }}</small>
                </div>
                <div
                  v-else-if="!offset && data.ai && !updating && !review"
                  class="insight"
                  role="status"
                  ref="guideResult"
                >
                  <button v-if="simple" class="origin" :disabled="!admin || busy" @click="show('consent')">
                    <Sparkles />{{ aiLabel }}<ChevronDown v-if="admin" />
                  </button>
                  <div>
                    <small class="advice-context">{{
                      text ? '上次建议' : '陪伴提示 · 下方按月龄和记录匹配'
                    }}</small>
                    <span>{{ data.ai.handoff }}</span>
                    <span v-if="now.play?.tip && !now.items.some((c: any) => c.tip)" class="row-advice"
                      >{{ now.play.title }} · “{{ now.play.tip }}”</span
                    >
                  </div>
                </div>
              </template>
              <template #source v-if="!offset && careTools">
                <button class="origin" :disabled="busy || !admin" @click="show('consent')">
                  <Sparkles v-if="data.ai" />{{
                    data.ai
                      ? data.ai.model === 'Qwen3-0.6B'
                        ? '本机千问'
                        : data.ai.model === 'qwen-plus'
                          ? '云端千问'
                          : 'AI 定制'
                      : data.authBlocked && !data.local
                        ? '云端鉴权失败 · 规则'
                        : data.billingBlocked && !data.local
                          ? 'AI 暂停 · 规则建议'
                          : onPhone
                            ? '规则建议'
                            : '本机建议'
                  }}<ChevronDown v-if="admin" />
                </button>
              </template>
            </MonthGuide>
            <template v-if="tab === 1 || (careTools && offset < 0)">
              <button v-if="simple" class="link" @click="go(0)">回到月龄计划 <ArrowRight /></button>
              <h2>
                <History />{{
                  tab === 1 ? '成长记录' : offset === -1 ? '上月记录' : month + offset + ' 月龄记录'
                }}<small>{{ entries.length }} 条</small>
              </h2>
              <section class="memo panel" v-if="admin && tab === 1 && data.memory?.days">
                <h3>
                  <Leaf /> 小芽记得
                  <small>来自 {{ data.memory.days }} 天的确认记录</small>
                </h3>
                <p v-if="data.memory.milestones.length">首次记录</p>
                <div v-if="data.memory.milestones.length" class="pathway">
                  <span v-for="t in data.memory.milestones" :key="t.key"
                    >{{ labels[t.key] }} <small>{{ relative(t.ago) }}</small></span
                  >
                </div>
                <div v-for="t in data.memory.trends" class="trend" :key="t.key">
                  <b>{{ labels[t.key] }}</b>
                  <span>近 7 天 {{ t.recent.seen ? t.recent.yes + ' / ' + t.recent.seen : '—' }}</span>
                  <span>前 7 天 {{ t.previous.seen ? t.previous.yes + ' / ' + t.previous.seen : '—' }}</span>
                </div>
                <small v-if="data.memory.trends.length"
                  >出现天数 / 有记录的天数。同一天按最后一次确认计，空白天不作推断。</small
                >
                <p>{{ summary(now.facts) || '近期没有仍生效的观察' }}</p>
                <small>当前有效的记忆会随下方记录的更正和撤销一起更新。</small>
              </section>
              <div class="panel empty" v-if="!entries.length">
                <Leaf />{{ tab === 1 ? '还没有记录，先记下宝宝的新变化吧。' : '这个月龄没有留下记录。'
                }}<button class="link" @click="go(0)">回到本月 <ArrowRight /></button>
              </div>
              <div v-for="e in entries" class="panel record">
                <small
                  >{{ e.day }}{{ e.month ? ' · ' + e.month + ' 月龄' : ''
                  }}{{ e.by ? ' · ' + roleName[e.by] : ''
                  }}{{ e.source === 'ai' ? ' · AI 整理后确认' : '' }}</small
                >
                <h3 v-if="summary(e.facts)">
                  {{ summary(e.facts).replace('今天', '当天') }}
                </h3>
                <p v-if="e.note" class="privateNote">{{ e.note }}</p>
                <button class="link" @click="edit(e.facts, e.index)">更正</button
                ><button class="link" @click="call('remove', { index: e.index }, () => show('changes'))">
                  撤销这条
                </button>
              </div>
            </template>
          </section>
          <aside v-if="careTools">
            <button
              v-if="
                !tab &&
                !risk &&
                !now.alert &&
                admin &&
                !offset &&
                data.recall !== undefined &&
                family.entries[data.recall]?.note
              "
              class="recall"
              @click="edit(family.entries[data.recall].facts, data.recall)"
            >
              <History /><span
                >千问找到一条旧记录 · {{ shortDate(family.entries[data.recall].day)
                }}<strong>{{ family.entries[data.recall].note }}</strong></span
              ><PenLine />
            </button>

            <section
              class="panel composer"
              :class="{
                compact: !composing && !text && !review && !busy && tab === 0,
              }"
              v-if="offset === 0"
            >
              <button v-if="!review && !text && !busy" class="quick" @click="openSwap">
                <ArrowLeftRight />{{ now.facts.carer ? now.facts.carer + '带 · 换班' : '今天谁带' }}
              </button>
              <button
                v-if="family.demo && !text && !review && !busy && !family.entries.length"
                class="quickDemo"
                @click="analyze()"
              >
                用示例更新计划 <ArrowRight />
              </button>
              <div class="row composer-title">
                <h2><PenLine />{{ review ? '核对一下' : '记一件新变化' }}</h2>
                <button v-if="review" class="link" @click="review = false">返回修改</button>
                <button v-else-if="family.demo" class="example" :disabled="busy" @click="text = sample">
                  <Lightbulb />试试示例
                </button>
              </div>
              <ObservationReview
                v-if="review"
                v-model="observed"
                :facts="summary(draft)"
                :text="text"
                :source="reviewSource"
                :dated="admin && !family.demo"
                :today="data.today"
                :note="note"
                :ai="mode === 'ai'"
                :busy="busy"
                @adjust="adjustDraft"
                @save="save"
              />
              <template v-else>
                <div class="inputBox">
                  <PenLine class="writeIcon" />
                  <textarea
                    @focus="composing = true"
                    v-model="text"
                    :disabled="busy"
                    maxlength="300"
                    aria-label="新变化"
                    :placeholder="
                      family.demo
                        ? '试记一件新变化…'
                        : !composing && !text
                          ? '写下宝宝的新变化…'
                          : '例如，今天会拍手了…'
                    "
                  ></textarea>
                </div>
                <small class="voice"
                  >{{
                    data.model
                      ? data.local
                        ? '云端 AI 每次单独授权，失败时转本机。'
                        : '授权后才会发送给云端。'
                      : data.local
                        ? '千问在家庭电脑运行，确认后才保存。'
                        : onPhone
                          ? '在家庭电脑处理，确认后同步。'
                          : '可用键盘语音输入，先校对再提交。'
                  }}{{ family.demo ? '这里只更新示例。' : '' }}</small
                >
                <div v-if="busy && !updating" class="pending"><Sparkles /> 正在整理这句话…</div>
                <div v-else class="compose-actions" :class="{ waiting: !text.trim() && !family.demo }">
                  <button
                    v-if="!data.model && data.local && !risk && !now.alert"
                    class="primary"
                    :disabled="busy"
                    @click="analyze(true, true)"
                  >
                    <Sparkles />{{ text.trim() ? '本机千问整理' : data.ai ? '更新 AI 计划' : '本机千问定制' }}
                  </button>
                  <button
                    v-else-if="data.model && !risk && !now.alert"
                    class="primary"
                    :disabled="busy"
                    @click="show('consent')"
                  >
                    <Sparkles />{{ text.trim() ? '用 AI 整理' : data.ai ? '重新定制' : '用 AI 定制计划' }}
                  </button>
                  <button
                    :class="(data.local || data.model) && !risk && !now.alert ? 'local' : 'primary'"
                    :disabled="busy"
                    @click="analyze()"
                  >
                    {{
                      text.trim()
                        ? onPhone
                          ? '在家庭电脑整理'
                          : data.local
                            ? '规则整理'
                            : '仅本机整理'
                        : family.demo
                          ? '用示例更新计划'
                          : '手动记录'
                    }}<ArrowRight v-if="!data.model" />
                  </button>
                </div>
              </template>
            </section>
            <section v-else class="panel monthInfo">
              <h2>
                {{ offset === 1 ? '为下月留个准备' : offset < 0 ? '回看成长' : '提前看看' }}
              </h2>
              <p>
                {{
                  offset === 1
                    ? '沿用已确认的观察和日常照护人。今天的临时换班和可用时间不会带入下月。'
                    : offset < 0
                      ? '可以查看这个月龄的指南和当时确认的记录。'
                      : '这里只展示分龄指南，家庭计划会在临近时按新记录调整。'
                }}
              </p>
              <button class="link" @click="shift(0)">回到本月 <ArrowRight /></button>
            </section>
            <button
              v-if="offset >= 0 && offset <= 1 && selected.play && !now.alert && !risk"
              class="game"
              @click="explain(selected.play)"
            >
              <div>
                <strong
                  ><Clock3 />{{ offset ? '下月' : '今天' }}一起玩 ·
                  {{ selected.facts.minutes || 5 }} 分钟</strong
                >
                <h3>{{ selected.play.title }}</h3>
                <p v-if="selected.play.tip" class="playtip"><Sparkles /> {{ selected.play.tip }}</p>
                <span>看看怎么玩 <ArrowRight /></span>
              </div>
              <Sticker kind="陪玩" />
            </button>
            <button class="panel handover" v-if="offset === 0 && tab === 0" @click="go(2)">
              <UsersRound /><span
                ><b>{{ now.facts.carer || '家人' }}的照护简报</b
                ><small
                  ><Sparkles v-if="data.ai?.handoff" />{{
                    data.ai?.handoff || '把今天要做的事放在一页里'
                  }}</small
                ></span
              ><ChevronRight />
            </button>
          </aside>
        </div>
        <section v-else class="brief panel" :class="{ large }">
          <div class="row">
            <h2>{{ now.facts.carer || '家人' }}的照护简报</h2>
            <div class="briefTools">
              <button class="link" @click="large = !large">
                {{ large ? '标准字' : '大字' }}</button><button class="link" @click="printBrief">
                <Printer />打印
              </button>
            </div>
          </div>
          <p>{{ title }} · {{ month }} 月龄 · {{ data.today }}</p>
          <div class="note">
            <template v-if="!now.alert"
              ><b>{{ now.facts.temporary ? '今天换班' : now.facts.carer ? '日常安排' : '今天陪玩' }}</b> ·
              {{ now.facts.carer || '家人' }}陪玩
              <span class="keep">{{ now.facts.minutes ? now.facts.minutes + ' 分钟' : '建议 5 分钟' }}</span>
              <button v-if="!readonly" class="link" @click="openSwap">换人带</button>
            </template>
            <div class="handled">
              <Check />{{ todayDone.length ? '已处理 · ' + todayDone.join('、') : '还没有已办记录' }}
            </div>
            <div v-if="data.ai" class="briefAI">AI 交接提醒 · {{ data.ai.handoff }}</div>
          </div>
          <div class="row briefHeading">
            <b>{{ now.alert ? '优先咨询专业人员' : '接下来做什么' }}</b><button
              v-if="admin && !family.demo"
              class="link"
              @click="manage(!!data.sharing)"
            >
              邀请家人 <ChevronRight />
            </button>
          </div>
          <article
            v-for="c in now.alert
              ? []
              : [...now.items.filter((x: any) => !routine(x)).slice(0, 3), ...(now.play ? [now.play] : [])]"
          >
            <h3>{{ c.owner ? c.owner + '负责 · ' : '' }}{{ c.title }}</h3>
            <p>{{ c.id !== 'play' && c.tip ? c.tip : c.body }}</p>
            <p v-if="c.id === 'play' && c.tip">可以这样说 · {{ c.tip }}</p>
            <button class="why" @click="explain(c)">原因与来源 <ChevronRight /></button>
          </article>
          <p v-if="!now.items.length && !now.play">暂无可用建议，请查看计划或咨询当地儿保。</p>
        </section>
        <footer>
          <LockKeyhole />{{ roleName[data.role] }} · {{ family.region === 'cn' ? '中国大陆' : '其他地区' }} ·
          {{ sandbox ? '刷新即清空' : family.demo ? '示例家庭' : '保存在家庭电脑' }} · 仅供照护参考
        </footer>
      </main>
    </template>
    <div v-if="sheet" class="overlay" @click.self="!busy && close()">
      <section
        class="modal"
        :class="{ 'consent-sheet': sheet === 'consent', 'profile-sheet': sheet === 'profile' }"
        role="dialog"
        aria-modal="true"
      >
        <button class="icon x" aria-label="关闭" @click="close()" :disabled="busy">
          <X />
        </button>
        <template v-if="sheet === 'detail'">
          <Sticker :kind="detail.kind" />
          <h2>{{ detail.title }}</h2>
          <p>{{ detail.body }}</p>
          <div v-if="detail.tip" class="note aiTip">
            <b><Sparkles />{{ detail.tip === detail.body ? 'AI 选用了上面的指南原文' : 'AI 建议' }}</b>
            <p v-if="detail.tip !== detail.body">{{ detail.tip }}</p>
          </div>
          <div class="note">
            <b>为什么推荐</b>
            <p>{{ detail.reason }}</p>
            <button
              v-for="o in evidence"
              v-if="admin && !offset"
              class="link evidence"
              @click="edit(family.entries[o.index].facts, o.index)"
            >
              {{ shortDate(o.day) }} ·
              {{
                o.key === 'carer'
                  ? now.facts.carer + '照护'
                  : (now.facts[o.key] ? '' : '否 · ') + labels[o.key]
              }}
              <PenLine />
            </button>
          </div>
          <template v-if="admin && !offset && detail.id !== 'play'">
            <label
              >交给谁来做<select
                :value="detail.owner || ''"
                @change="change(detail, 'assign', ($event.target as HTMLSelectElement).value)"
              >
                <option value="">暂不分工</option>
                <option v-for="c in carers" :value="c">{{ c }}</option>
              </select></label
            >
            <div class="row actions">
              <button class="sub" @click="change(detail, 'pause')"><Clock3 />明天再看</button
              ><button class="primary" @click="change(detail, 'done')"><Check />已完成</button>
            </div>
          </template>
          <button
            v-if="data.role === 'carer' && !offset && detail.id !== 'play'"
            class="primary"
            @click="change(detail, 'done')"
          >
            <Check />已完成
          </button>
          <button
            class="more"
            v-if="admin && !offset && detail.id !== 'play'"
            @click="change(detail, 'hide')"
          >
            不适合我家
          </button>
          <h4><BookOpen />参考来源</h4>
          <a v-for="r in detail.refs" :href="r.url" target="_blank" rel="noreferrer"
            >{{ r.name }} <ExternalLink /><small>{{ r.region }} · {{ r.range }} · {{ r.checked }} 核验</small
            ><small>{{ r.locator }} · {{ r.status === 'approved' ? '专业已审' : '待专业复核' }}</small></a
          >
        </template>
        <template v-if="sheet === 'edit'">
          <h2>{{ idx === undefined ? '确认新变化' : '更正这条记录' }}</h2>
          <p>
            {{
              idx === undefined
                ? (mode === 'ai' ? 'AI 提取' : mode === 'manual' ? '手动填写' : '离线整理') + ' · '
                : ''
            }}请核对后保存。未提及的项目沿用其他记录。
          </p>
          <div v-if="idx === undefined && text" class="quote">{{ text }}</div>
          <div v-if="unclear && idx === undefined && mode !== 'manual'" class="note">
            这句话有些不确定，请核对下面的项目，尤其是谁在带。没选的不会新增。
          </div>
          <div v-else-if="idx === undefined && mode !== 'manual' && !Object.keys(draft).length" class="note">
            还没有匹配到具体项目，可以只留一句细节，或从下方选择。
          </div>
          <div v-if="draft.risk || risk" class="alert">{{ warning }}</div>
          <details
            v-if="admin"
            class="noteEditor"
            :open="!!note || (mode !== 'manual' && !Object.keys(draft).length)"
          >
            <summary>让小芽记住一句细节（选填）</summary>
            <textarea
              v-model.trim="note"
              maxlength="80"
              placeholder="记下宝宝特别喜欢的事或家里的习惯"
            ></textarea>
            <button
              v-if="text && idx === undefined && !note && text.length <= 80"
              class="link"
              @click="note = text"
            >
              填入刚才的话
            </button>
            <p>
              仅监护人可见，保存在家庭电脑。本机千问可在以后定制时找回这条记录，云端计划不会读取这段细节。
            </p>
          </details>
          <FactPicker :month="month" v-model="draft" :admin="admin" />
          <label v-if="draft.night"
            >夜醒次数（选填）<input v-model="draft.wakes" placeholder="如 2 或 2–3" maxlength="5"
          /></label>
          <details class="extra-observation" :open="!!draft.carer || !!draft.minutes || !simple">
            <summary>
              {{ admin && idx === undefined && !family.demo ? '日期与照护安排' : '照护安排' }}（选填）
            </summary>
            <label v-if="admin && idx === undefined && !family.demo"
              >记录日期<input
                type="date"
                v-model="observed"
                :max="data.today"
                :min="new Date(Date.parse(data.today) - 90 * 86400000).toISOString().slice(0, 10)"
            /></label>
            <label
              >谁来照护<select v-model="draft.carer">
                <option :value="undefined">未提及</option>
                <option v-for="c in carers" :value="c">{{ c }}</option>
              </select></label
            >
            <label v-if="draft.carer">仅限当天<input type="checkbox" v-model="draft.temporary" /></label>
            <label
              >当天可用分钟<input
                type="number"
                min="1"
                max="60"
                v-model.number="draft.minutes"
                placeholder="1～60"
            /></label>
          </details>
          <button class="primary" @click="save" :disabled="busy">
            {{ mode === 'ai' && idx === undefined && !draft.risk ? '确认并生成 AI 计划' : '确认并更新计划' }}
            <ArrowRight />
          </button>
        </template>
        <template v-if="sheet === 'changes'">
          <h2>计划已更新</h2>
          <p>{{ summary(now.facts) || '暂未记录家庭变化' }}</p>
          <div v-if="now.alert" class="alert">{{ now.alert }}</div>
          <div v-for="c in data.changes" class="diff">
            <span class="tag">{{ c.kind }}</span><b>{{ c.title }}</b>
            <p>{{ c.reason }}</p>
          </div>
          <div v-if="!data.changes.length" class="note">已重新核对，目前没有需要变动的提醒。</div>
          <button class="primary" @click="viewTab(0)">查看本月计划 <ArrowRight /></button>
          <button v-if="careTools" class="more" @click="viewTab(2)">查看照护简报</button>
        </template>
        <template v-if="sheet === 'profile'">
          <h2>{{ editing ? '添加宝宝' : '家庭设置' }}</h2>
          <template v-if="!editing">
            <div class="pills">
              <button
                v-for="(f, i) in data.choices"
                :class="{ chosen: f.id === family.id }"
                @click="switchFamily(f.id)"
              >
                {{ f.demo ? '小满 · 示例' : names(f, Number(i)) }}</button><button @click="setup(true)">
                <Plus />添加宝宝
              </button>
            </div>
            <p v-if="family.demo">小满是固定在 11 个月 23 天的虚构宝宝。添加宝宝可从空白记录开始。</p>
          </template>
          <details class="profile-fields" :open="editing" :key="family.id + String(editing)">
            <summary v-if="!editing">
              <UserRound />宝宝资料
              <span>{{ month }} 月龄 · {{ family.region === 'cn' ? '中国大陆' : '其他地区' }}</span
              ><ChevronDown />
            </summary>
            <template v-if="editing || !family.demo">
              <label
                >小名（选填）<input v-model.trim="form.nickname" maxlength="8" placeholder="不用真实姓名"
              /></label>
              <label
                >月龄方式<select v-model="form.date">
                  <option :value="false">只填月龄</option>
                  <option :value="true">按生日计算</option>
                </select></label
              >
              <label v-if="form.date">出生日期<input type="date" v-model="form.birth" /></label
              ><label v-else
                >满月龄<input type="number" min="1" max="24" v-model.number="form.months"
              /></label>
              <p>支持 1～24 月龄。只填月龄需手动更新，按生日则每天打开时自动计算。</p>
            </template>
            <label
              >所在地区<select v-model="form.region">
                <option value="cn">中国大陆</option>
                <option value="other">其他地区</option>
              </select></label
            >
            <button class="primary" @click="updateProfile">
              {{ editing ? '创建空白计划' : '保存设置' }}
            </button>
            <p>
              {{
                editing
                  ? '创建后从空白记录开始，不带入示例。请由监护人填写。'
                  : sandbox
                    ? '体验数据仅保留在当前页面，刷新即清空。'
                    : '家庭资料加密保存在本机服务。仅在同意后使用外部 AI。请为家庭保存恢复码。'
              }}
            </p>
          </details>
          <button v-if="!editing" class="link memberLink" @click="manage(false)">
            <ShieldCheck />家庭成员与设备 <ChevronRight />
          </button>
          <button v-if="!editing" class="link memberLink" @click="show('consent')">
            <Sparkles />模型与数据使用 <ChevronRight />
          </button>
        </template>
        <label
          v-if="(sheet === 'profile' && !editing) || (sheet === 'members' && data.role === 'carer')"
          class="care-preference"
        >
          <span
            >显示记录与照护工具<small>{{
              text ? '请先处理输入框里的草稿' : '换班、陪玩和简报，仅在此浏览器显示'
            }}</small></span
          >
          <input
            type="checkbox"
            role="switch"
            aria-label="显示记录与照护工具"
            :checked="careTools"
            :disabled="busy || !!text"
            @change="toggleCareTools"
          />
        </label>
        <button v-if="sheet === 'profile' && !editing" class="danger" @click="show('clear')">
          清空所有家庭资料
        </button>
        <template v-if="sheet === 'swap'">
          <h2>今天谁带宝宝？</h2>
          <p>只改今天，明天恢复日常安排。</p>
          <div class="pills swap">
            <button v-for="c in carers" :class="{ chosen: swap === c }" @click="swap = c">
              {{ c }}
            </button>
          </div>
          <h4>能一起玩多久？</h4>
          <div class="pills swap">
            <button v-for="n in [3, 5, 10, 15]" :class="{ chosen: minutes === n }" @click="minutes = n">
              {{ n }} 分钟
            </button>
          </div>
          <button class="primary" :disabled="!swap || busy" @click="saveSwap">保存今天的安排</button>
        </template>
        <template v-if="sheet === 'migrate'">
          <h2>迁移旧版资料</h2>
          <p>
            用本浏览器的旧凭证读取本机旧档案，替换当前试用记录。成功后删除对应旧版明文文件，不传给模型。请先关闭其他旧版窗口。
          </p>
          <button class="primary" @click="migrate">同意迁移并删除旧文件</button
          ><button class="more" @click="close">暂不迁移</button>
        </template>
        <PhoneShare
          v-if="sheet === 'phone' && network.room"
          :key="network.room"
          :network="network"
          :id="family.id"
          :title="title"
          :demo="family.demo"
          :busy="busy"
          @approve="approve"
          @refresh="manage(true)"
          @manage="manage(false)"
        />
        <template v-if="sheet === 'members'">
          <h2>家庭成员与设备</h2>
          <p>
            {{ roleName[data.role] }} · 本次登录至
            {{ displayTime(data.expires) }}
          </p>
          <button v-if="admin && network.room" class="primary" @click="show('phone')">
            <Smartphone />扫码连接手机
          </button>
          <p v-else-if="admin">手机入口未开启。请将电脑连上家庭 Wi-Fi，双击项目里的「手机共享.command」。</p>
          <details v-if="admin && !family.demo" :open="!network.room">
            <summary>其他邀请方式与恢复码</summary>
            <label
              >分享范围<select v-model="permission" @change="invite = ''">
                <option value="brief">只读简报</option>
                <option value="carer">照护人</option>
                <option value="guardian">监护人</option>
              </select></label
            >
            <p>
              {{
                permission === 'guardian'
                  ? '可管理和删除全家所有资料，登录 90 天。'
                  : permission === 'carer'
                    ? '只看当前宝宝的计划、补充观察和标为完成，登录 7 天。'
                    : '仅能查看当前宝宝的交接简报，登录 30 分钟。'
              }}
            </p>
            <button class="primary" :disabled="busy" @click="grant()">生成一次性邀请码</button>
            <p>
              10 分钟内，在电脑的新浏览器里进入「家庭设置 → 家庭成员与设备」粘贴邀请码。手机请使用扫码连接。
            </p>
            <details>
              <summary>设备丢失怎么办？</summary>
              <p>恢复码可在一年内使用一次，拥有监护人全部权限。请离线妥善保管，用过后重新生成。</p>
              <button class="link" @click="grant(true)">生成家庭恢复码</button>
            </details>
            <div class="note code" v-if="invite">
              <code>{{ invite }}</code><button class="link" @click="copyCode"><Copy />复制</button>
            </div>
          </details>
          <template v-if="!onPhone && admin && family.demo && data.choices.length === 1">
            <label
              >加入已有家庭<input
                v-model="joinCode"
                type="password"
                autocomplete="off"
                placeholder="邀请码或恢复码"
            /></label>
            <p>加入后将替换此浏览器的示例记录。</p>
            <button class="primary" :disabled="busy || joinCode.trim().length !== 64" @click="join">
              加入家庭
            </button>
          </template>
          <h4 v-if="devices.length">访问管理</h4>
          <p v-if="devices.length">按最近连接排序。用设备编号和到期时间识别家人的手机。</p>
          <p v-else-if="!admin">本设备编号 {{ data.device }} · 退出后需要重新配对。</p>
          <div v-for="d in devices" class="device row">
            <span
              >{{ roleName[d.role] }} ·
              {{
                d.self
                  ? '当前设备'
                  : d.pending
                    ? d.expires - Date.now() > 600000
                      ? '恢复码'
                      : '待领取'
                    : '已连接'
              }}<small>至 {{ displayTime(d.expires) }} · {{ d.id.slice(0, 5) }}</small></span
            ><button
              v-if="!d.self"
              class="danger"
              @click="
                call('revoke', { device: d.id }, (v) => {
                  devices = v.devices
                  invite = ''
                  toast('已撤销')
                })
              "
            >
              撤销访问
            </button>
          </div>
          <button class="danger" @click="leave">退出此设备</button>
        </template>
        <template v-if="sheet === 'clear'"
          ><h2>清空所有资料？</h2>
          <p v-if="sandbox">将清空本页的体验记录。</p>
          <p v-else>当前家庭所有宝宝、记录、分工和设备授权将永久删除。旧版未迁移资料和独立备份不受影响。</p>
          <button class="danger" @click="clearAll">确认全部清空</button></template
        >
        <template v-if="sheet === 'demoShare' && sandbox">
          <h2>家庭共享</h2>
          <p>在线体验没有连接家庭服务。请在本机运行小芽后，再邀请家人或连接手机。</p>
          <a class="primary" :href="sandbox.home + '#start'">查看本机运行方法</a>
        </template>
        <template v-if="sheet === 'previewConsent'">
          <h2><Sparkles />预览 {{ month + offset }} 月龄计划</h2>
          <p v-if="sandbox">使用本页记录和分龄参考预览，不调用模型。</p>
          <p v-else>
            仅本次将当前和目标月龄、已确认的成长观察、首次与最近记录距今天数和两周统计发送至
            {{ data.model }}。对方可能留存输入。
          </p>
          <p>预览单独保存，不修改本月计划或宝宝的月龄。不会发送草稿、历史原话、私有笔记或照护排班。</p>
          <button class="primary" :disabled="busy || !offset || !!text || review" @click="previewPlan">
            同意并生成预览
          </button>
          <button class="more" @click="close">只看分龄参考</button>
        </template>
        <template v-if="sheet === 'consent'">
          <h2><Sparkles />{{ text.trim() ? '整理新变化' : '为这个家定制计划' }}</h2>
          <h4 v-if="sandbox">演示使用分龄参考和千问示例，不发送输入。</h4>
          <h4 v-else-if="data.model">云端 AI · {{ data.provider }}</h4>
          <div v-if="data.authBlocked" class="alert">
            上次云端鉴权失败。可重新授权重试，或在家庭电脑双击「配置百炼.command」验证密钥。
          </div>
          <div v-if="data.billingBlocked" class="alert">
            模型服务上次返回余额不足。家庭共享和规则建议可继续使用。恢复额度后，可在这里授权重试。
          </div>
          <p v-if="!data.model && !data.local">未配置模型，仍可按规则记录。</p>
          <template v-if="data.model">
            <div class="quote" v-if="text.trim()">{{ text }}</div>
            <p v-if="!sandbox && text.trim()">仅本次发送这句话，核对后再生成建议。请先去掉姓名和住址。</p>
            <p v-if="!sandbox">
              生成计划会发送月龄、已确认的动作与交流记录、距今天数和两周统计。接收方
              {{ data.model }} 可能留存输入。
            </p>
            <details class="shared-context">
              <summary>查看本次参考的资料</summary>
              <b>{{ month }} 月龄</b>
              <p>{{ data.planFacts || '仅分龄参考' }}</p>
              <p v-if="!sandbox">
                包含首次与最近记录距今天数、分龄参考。生成计划不发送生日、排班、历史原话或私有细节。
              </p>
            </details>
            <small v-if="data.local">云端不可用时，本次自动切换到本机千问。</small>
            <button
              v-if="!risk && (!now.alert || text.trim()) && month <= 24"
              class="primary"
              :disabled="busy"
              @click="analyze(true)"
            >
              {{ text.trim() ? '同意本次 AI 整理与定制' : '同意并生成本次计划' }}
            </button>
            <div v-else class="note">请先查看本机提醒。</div>
          </template>
          <div class="device-choice" v-if="data.local">
            <p v-if="!data.model">
              使用本机 {{ data.local }} 整理输入和已确认的观察。私有细节仅在家庭电脑检索。
            </p>
            <button
              v-if="!risk && !now.alert"
              :class="data.model ? 'link' : 'primary'"
              @click="analyze(true, true)"
            >
              {{ text.trim() ? '本机千问整理' : '本机千问定制' }}
            </button>
          </div>
          <button class="more" v-if="text.trim()" @click="analyze()">
            {{ onPhone ? '在家庭电脑整理' : '仅在本机整理' }}
          </button>
          <button
            class="more"
            v-if="data.ai || Object.keys(data.plans || {}).length"
            @click="call('forgetAI', {}, () => show(''))"
          >
            清除所有月龄的 AI 计划
          </button>
        </template>
      </section>
    </div>
  </template>
  <PhoneEntry v-else-if="onPhone" :pin="pin" :problem="pairProblem" @retry="startPair()" />
  <div v-else-if="!error" class="empty">
    <img width="42" src="../public/seed.svg" alt="" />正在读取月龄计划…
  </div>
</template>
