<script setup lang="ts">
import { ref, computed, onUnmounted, onMounted, nextTick } from 'vue'
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-vue-next'
const props = defineProps<{ current: number; offset: number }>()
const emit = defineEmits<{ shift: [n: number] }>()
const selected = computed(() => props.current + props.offset)
const root = ref<HTMLElement>(),
  trigger = ref<HTMLButtonElement>(),
  open = ref(false)
function dismiss(e: Event) {
  if (!root.value?.contains(e.target as Node)) open.value = false
}
function choose(n: number) {
  if (open.value) trigger.value?.focus({ preventScroll: true })
  open.value = false
  emit('shift', n)
}
function cancel() {
  open.value = false
  trigger.value?.focus()
}
function toggle() {
  open.value = !open.value
  if (open.value)
    nextTick(() =>
      root.value?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true }),
    )
}
onMounted(() => document.addEventListener('pointerdown', dismiss))
onUnmounted(() => document.removeEventListener('pointerdown', dismiss))
</script>
<template>
  <div
    class="age-axis"
    ref="root"
    role="group"
    aria-label="切换月龄"
    @keydown.esc.stop="cancel"
    @focusout="
      (e) => {
        if (e.relatedTarget && !root?.contains(e.relatedTarget as Node)) open = false
      }
    "
  >
    <button v-if="offset" class="return-now" @click="choose(0)">回本月</button>
    <button aria-label="上一个月" :disabled="selected <= 1" @click="choose(offset - 1)">
      <ChevronLeft />
    </button>
    <button class="age-select" ref="trigger" aria-label="选择月龄" :aria-expanded="open" @click="toggle">
      {{ selected }} 月龄 <ChevronDown />
    </button>
    <button aria-label="下一个月" :disabled="selected >= 24" @click="choose(offset + 1)">
      <ChevronRight />
    </button>
    <div class="age-track" v-if="open">
      <button
        v-for="n in 24"
        :key="n"
        :aria-label="n + ' 月龄'"
        :aria-pressed="n === selected"
        @click="choose(n - current)"
      >
        {{ n }}<small v-if="n === current">本月</small>
      </button>
    </div>
  </div>
</template>
