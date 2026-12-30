<script setup lang="ts">
import Journey from './Journey.vue'
import Toy from './Toy.vue'
import { computed, ref, nextTick } from 'vue'
import { ChevronDown, ChevronRight, Check, Plus, ExternalLink, Sparkles, RotateCcw } from 'lucide-vue-next'
import { guideRows, groupActions, isSkill as skill, type Topic, type Row } from '../core/months.ts'
import { labels, type Facts, type Card, type plan } from '../core/guide.ts'

import type { renderGrowth } from '../core/growth'
type Key = keyof typeof labels
const props = defineProps<{
  growth?: ReturnType<typeof renderGrowth>
  month: number
  day: string
  region: string
  facts: Facts
  pending?: (id: Topic) => string
  offset: number
  canEdit: boolean
  admin: boolean
  actions?: ReturnType<typeof plan>
  currentIds: string[]
}>()
const emit = defineEmits<{
  shift: [n: number]
  record: [key: Key]
  correct: [key: Key]
  explain: [card: Card]
  change: [card: Card, action: string]
}>()
const titles = {
  move: '大动作',
  hands: '手部互动',
  talk: '语言沟通',
  sleep: '睡眠作息',
  food: '奶量饮食',
  health: '儿保疫苗',
}
const opened = ref<Topic>()
const current = computed(() => props.offset === 0)
const rows = computed(() => {
  const actions = groupActions(props.actions)
  return guideRows(props.month, props.region, props.day, props.facts, props.offset).map((row) => {
    const { known } = row
    const options = row.keys.filter(
      (k) => !known.includes(k) && (props.admin || !['booked', 'check12'].includes(k)),
    )
    const group = actions[row.id]
    // Early play cards are also used by the local model. Avoid repeating the same activity in the guide.
    if (props.month < 9)
      group.items = group.items.filter((c) => c.body !== row.action || (c.tip && c.tip !== c.body))
    const waiting = [
      ...group.finished.map((card) => ({ card, status: '已完成', action: 'done' })),
      ...group.paused.map((card) => ({ card, status: '明天再看', action: 'pause' })),
    ]
    const advice = group.items.find((card) => card.tip)
    const familyAction = current.value && group.items.find((card) => card.basis === '家庭记录')
    const step = skill(row.id) ? props.growth?.[row.id] : undefined
    return {
      ...row,
      step,
      options,
      group,
      waiting,
      advice,
      familyAction,
      pendingText: props.pending?.(row.id),
    }
  })
})
function tipLabel(card: Card) {
  return card.tip === card.body ? 'AI 选用' : 'AI 建议'
}
function caption(row: Row) {
  if (!current.value) return props.month + ' 月龄' + (skill(row.id) ? '看什么' : '参考')
  if (skill(row.id)) return props.month === 11 ? '周岁前后看什么' : '这个阶段看什么'
  return row.id === 'health' ? '本月关注' : '日常参考'
}
const shortLabels: Partial<Record<Key, string>> = {
  clap: '拍手',
  wave: '挥手再见',
  putIn: '放进盒子',
  stand: '扶站',
  walk: '扶走',
  callParent: '叫家人',
  echo: '模仿发音',
}
function display(key: Key) {
  if (key === 'night' && props.facts.night === false) return '夜里没醒'
  if (key === 'appetite' && props.facts.appetite === false) return '进食积极性未下降'
  return key === 'night' && props.facts.wakes ? '夜醒 ' + props.facts.wakes + ' 次' : labels[key]
}
async function toggle(id: Topic, e: MouseEvent) {
  const target = e.currentTarget as HTMLElement
  opened.value = opened.value === id ? undefined : id
  await nextTick()
  // Closing a longer section above this one can move the selected row off screen.
  if (
    opened.value &&
    (target.getBoundingClientRect().top < 0 || target.getBoundingClientRect().top > window.innerHeight * 0.54)
  )
    target.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <section class="month-guide" aria-label="月龄指南">
    <div class="guide-head">
      <h2>{{ growth ? '成长计划' : '月龄指南' }}</h2>
      <slot name="source"></slot>
      <Journey :current="month - offset" :offset="offset" @shift="emit('shift', $event)" />
    </div>
    <slot name="result" />
    <p v-if="offset > 0 && rows.length && !growth" class="stage-note" role="status">
      对照 {{ month - offset }} 月龄 ·
      {{ rows.some((row) => row.newFocus) ? '可以留意这些新本领' : '部分参考相同，点开看这个月的玩法' }}
    </p>
    <p v-else-if="offset < 0 && rows.length" class="stage-note" role="status">
      {{ month }} 月龄回顾 · 只显示当月留下的记录
    </p>
    <p v-if="!rows.length" class="guide-note">暂时没有可核验的分龄参考，请咨询当地儿保。</p>
    <div
      v-for="item in rows"
      :key="month + item.id"
      :class="['guide-item', item.id, { opened: opened === item.id }]"
    >
      <button
        class="guide-line"
        :aria-expanded="opened === item.id"
        :aria-controls="'row-' + item.id"
        @click="toggle(item.id, $event)"
      >
        <span class="guide-symbol"><Toy :topic="item.id" /></span>
        <b>{{
          !growth && item.id === 'hands' && item.group.items.some((c) => c.id === 'goodbye')
            ? '互动与告别'
            : titles[item.id]
        }}</b>
        <span class="guide-copy">
          <span v-if="growth && !item.step && skill(item.id)" class="focus-label">分龄参考</span>
          <span v-if="item.newFocus && !growth" class="focus-label">新关注</span
          ><span :class="{ 'growth-goal': item.step }">{{ item.step?.goal || item.title }}</span>
          <span v-if="item.pendingText" class="pending-observation">待确认 · {{ item.pendingText }}</span>
          <span v-else-if="item.step && opened !== item.id" class="row-advice">
            {{ item.id === growth?.focus ? '留意 · ' + item.step.observe : item.step.action }}
          </span>
          <span v-else-if="opened !== item.id && item.advice" class="row-advice"
            ><Sparkles /> {{ tipLabel(item.advice) }} · {{ item.advice.tip }}</span
          >
          <span v-else-if="opened !== item.id && item.familyAction" class="row-advice"
            >可以试试 · {{ item.familyAction.title }}</span
          >
          <small v-if="item.step && !item.pendingText && opened !== item.id"
            ><Check v-if="item.step.evidence?.positive" />{{
              item.step.evidence?.label || month + ' 月龄参考'
            }}</small
          >
          <small v-else-if="!item.pendingText && item.known.length && opened !== item.id"
            ><Check />{{ offset > 0 ? '目前已会 · ' : ''
            }}{{
              item.known.slice(0, 2).map(display).join(' · ') +
              (item.known.length > 2 ? ' 等 ' + item.known.length + ' 项' : '')
            }}</small
          >
        </span>
        <ChevronDown class="guide-arrow" />
      </button>
      <div :id="'row-' + item.id" v-show="opened === item.id" class="guide-body">
        <template v-if="item.step">
          <div class="guide-part plan-action">
            <h3>{{ offset ? '届时可以试试' : '今天怎么做' }}</h3>
            <p>{{ item.step.action }}</p>
          </div>
          <div class="guide-part">
            <h3>下次留意</h3>
            <p>{{ item.step.observe }}</p>
          </div>
          <div class="guide-part plan-basis">
            <h3>为什么选这项</h3>
            <div v-if="item.step.evidence">
              <p>{{ item.step.evidence.label }} · {{ item.step.evidence.day }} 记录</p>
              <small v-if="item.step.evidence.first && item.step.evidence.first !== item.step.evidence.day"
                >最早记录于 {{ item.step.evidence.first }}</small
              >
              <small v-if="item.step.evidence.recent?.seen"
                >近一周有 {{ item.step.evidence.recent.seen }} 天记录，{{
                  item.step.evidence.recent.yes
                }}
                天观察到</small
              >
            </div>
            <p v-else>暂无相关家庭记录，按 {{ month }} 月龄参考设计。</p>
          </div>
        </template>
        <div class="guide-part">
          <h3>{{ caption(item) }}</h3>
          <p>{{ item.reference }}</p>
        </div>
        <div
          class="guide-part family-observation"
          v-if="current || (offset < 0 && admin) || (offset > 0 && item.known.length)"
        >
          <h3>
            {{
              offset < 0 ? '当月记录' : offset > 0 ? '目前已会' : skill(item.id) ? '宝宝已会' : '家里已记录'
            }}
          </h3>
          <div>
            <div v-if="item.known.length" class="record-keys known">
              <template v-for="key in item.known" :key="key">
                <button
                  v-if="current && admin && canEdit"
                  :aria-label="'更正' + display(key)"
                  @click="emit('correct', key)"
                >
                  <Check />{{ display(key) }}
                </button>
                <span v-else><Check />{{ display(key) }}</span>
              </template>
            </div>
            <small v-else>{{ offset < 0 ? '这个月没留下相关记录' : '还没有确认的记录' }}</small>
            <div v-if="current && canEdit && item.options.length" class="record-keys new-keys">
              <button
                v-for="key in item.options"
                :key="key"
                :aria-label="'在指南记下' + labels[key]"
                @click="emit('record', key)"
              >
                <Plus />{{ shortLabels[key] || labels[key] }}
              </button>
            </div>
          </div>
        </div>
        <div
          class="guide-part family-practice"
          v-if="!item.step || item.group.items.length || item.waiting.length || item.group.hidden.length"
        >
          <h3>{{ item.step ? '相关提醒' : '家长怎么做' }}</h3>
          <div>
            <p v-if="!item.step">{{ item.action }}</p>
            <div v-for="c in item.group.items" :key="c.id" class="guide-action">
              <button class="action-copy" @click="emit('explain', c)">
                <span class="action-title">
                  <small v-if="offset === 1">{{ currentIds.includes(c.id) ? '延续' : '新增' }}</small>
                  <small v-else-if="c.owner">{{ c.owner }}</small>
                  <span>{{ c.title }}</span><ChevronRight />
                </span>
                <span v-if="c.tip" class="action-tip"><Sparkles /> {{ tipLabel(c) }} · {{ c.tip }}</span>
              </button>
            </div>
            <template v-if="current && admin">
              <button
                v-for="w in item.waiting"
                :key="w.card.id"
                class="restore-action"
                @click="emit('change', w.card, w.action)"
              >
                <RotateCcw />{{ w.status }} · {{ w.card.title }}
              </button>
              <details v-if="item.group.hidden.length" class="hidden-actions">
                <summary>已收起 {{ item.group.hidden.length }} 项</summary>
                <button
                  v-for="c in item.group.hidden"
                  :key="c.id"
                  class="restore-action"
                  @click="emit('change', c, 'hide')"
                >
                  {{ c.title }} · 恢复
                </button>
              </details>
            </template>
          </div>
        </div>
        <details v-if="item.refs.length" class="guide-refs">
          <summary>{{ item.step ? '查看分龄依据' : '查看依据' }}</summary>
          <small v-if="item.step">千问根据分龄资料设计了互动，具体玩法由模型生成。</small>
          <small v-if="item.detail !== item.reference">{{ item.detail }}</small>
          <a v-for="s in item.refs" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">
            {{ s.name }} <ExternalLink /><small>{{ s.range }} · {{ s.region }} · {{ s.locator }}</small>
          </a>
        </details>
      </div>
    </div>
    <p v-if="rows.length" class="guide-note">
      {{
        offset > 0
          ? '正在预览其他月龄，回到本月可以记录新变化。'
          : '动作和语言按阶段观察，宝宝可以有自己的节奏。'
      }}
    </p>
  </section>
</template>
