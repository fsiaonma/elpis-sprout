<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Plus, X } from 'lucide-vue-next'
import { infantKeys } from '../core/infancy'
import { labels } from '../core/guide'
type Key = keyof typeof labels
const props = defineProps<{ admin: boolean; month: number }>()
const facts = defineModel<Record<string, boolean | undefined>>({ required: true })
const groups: Record<string, Key[]> =
  props.month < 9
    ? {
        动作: infantKeys(props.month, 'move'),
        小手: infantKeys(props.month, 'hands'),
        表达: infantKeys(props.month, 'talk'),
        日常: props.month >= 6 ? ['night', 'teeth', 'appetite', 'risk'] : ['night', 'teeth', 'risk'],
      }
    : {
        动作: ['sit', 'stand', 'crawl', 'walk', 'steps', 'independent', 'run', 'kick'],
        小手: ['transfer', 'clap', 'wave', 'putIn', 'stack', 'dress', 'imitate', 'bothHands'],
        表达: ['nameResponse', 'echo', 'point', 'callParent', 'words', 'instruction', 'twoWords'],
        日常: ['night', 'teeth', 'selfFeed', 'appetite', 'find', 'goodbye', 'book'],
        家里: ['drawer', 'locked', 'safeHome', 'booked', 'check12', 'risk'],
      }
const choices = computed(() => (Object.keys(labels) as Key[]).filter((k) => facts.value[k] !== undefined))
const page = ref(choices.value.length ? '' : '动作')
function set(key: Key, val: boolean | undefined) {
  const next = { ...facts.value }
  if (val === undefined) delete next[key]
  else next[key] = val
  facts.value = next
}
</script>
<template>
  <div class="fact-picker">
    <div class="fact-switch" v-for="key in choices" :key="key">
      <span>{{ labels[key] }}</span>
      <button
        v-for="v in [true, false]"
        v-show="admin || key !== 'risk' || v"
        :key="String(v)"
        :aria-label="labels[key] + '，改为' + (v ? '是' : '否')"
        :aria-pressed="facts[key] === v"
        @click="set(key, v)"
      >
        {{ v ? '是' : '否' }}
      </button>
      <button :aria-label="'不记录' + labels[key]" @click="set(key, undefined)"><X /></button>
    </div>
    <button v-if="!page" class="link" @click="page = '动作'"><Plus />补充变化</button>
    <template v-else>
      <div class="groups">
        <button v-for="(_, name) in groups" :key="name" :aria-pressed="page === name" @click="page = name">
          {{ name }}
        </button>
      </div>
      <div class="choices">
        <button
          v-for="k in groups[page].filter((k) => admin || !['check12', 'booked'].includes(k))"
          :key="k"
          :aria-pressed="facts[k] === true"
          @click="set(k, facts[k] === true ? undefined : true)"
        >
          <Check v-if="facts[k] === true" /><Plus v-else />{{ labels[k] }}
        </button>
      </div>
    </template>
  </div>
</template>
<style scoped>
.fact-picker {
  margin: 14px 0;
}
.fact-switch,
.groups,
.choices {
  display: flex;
  gap: 5px;
  align-items: center;
  margin-bottom: 8px;
}
.fact-switch span {
  flex: 1;
}
button {
  min-width: 36px;
  min-height: 38px;
  color: var(--sub);
  font-size: 14px;
  border-radius: 13px;
}
button[aria-pressed='true'] {
  background: #eee9ff;
  color: #6147a8;
  font-weight: 650;
}
svg {
  width: 15px;
}
.groups {
  border-bottom: 1px solid var(--line);
  padding-bottom: 5px;
}
.groups button {
  flex: 1;
}
.choices {
  flex-wrap: wrap;
  gap: 8px;
}
.choices button {
  padding: 4px 10px;
  border: 1px solid var(--line);
}
</style>
