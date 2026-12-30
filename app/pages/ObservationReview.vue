<script setup lang="ts">
import { ArrowRight, PenLine } from 'lucide-vue-next'
defineProps<{
  text: string
  facts: string
  source: string
  dated: boolean
  today: string
  note: string
  ai: boolean
  busy: boolean
}>()
const observed = defineModel<string>({ required: true })
defineEmits<{ adjust: []; save: [] }>()
</script>
<template>
  <small class="disclose">{{ source }} · 点下方内容可更正</small>
  <div class="quote">{{ text }}</div>
  <button class="facts" :disabled="busy" @click="$emit('adjust')">
    <span>{{ facts }}</span><PenLine />
  </button>
  <label class="observed" v-if="dated"
    >记录日期<input
      type="date"
      v-model="observed"
      :max="today"
      :min="new Date(Date.parse(today) - 90 * 86400000).toISOString().slice(0, 10)"
  /></label>
  <small v-if="note" class="disclose">私有细节 · {{ note }}</small>
  <button class="primary" :disabled="busy" @click="$emit('save')">
    {{ ai ? '确认并生成 AI 计划' : '确认并更新计划' }}<ArrowRight />
  </button>
  <small v-if="ai" class="disclose">还没保存。确认后，AI 会结合家庭记录，把建议显示在月龄指南里。</small>
</template>
