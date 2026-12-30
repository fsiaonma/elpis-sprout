import { ref, computed, watchEffect } from 'vue'
import records from './replay.json'
const params = new URLSearchParams(location.search)
export const en = ref(params.get('lang') === 'en')
export const t = (zh, english) => (en.value ? english : zh)
export const repo = 'https://github.com/fsiaonma/elpis-sprout'
export const install = 'git clone ' + repo + '.git && cd elpis-sprout && npm ci && npm run dev'
export const story = ref(['0', '1', '2', '3'].includes(params.get('story')) ? Number(params.get('story')) : 0)
export function link(path, i) {
  const query = new URLSearchParams()
  if (en.value) query.set('lang', 'en')
  if (i != null) query.set('story', String(i))
  return query.size ? path + '?' + query : path
}
export const notes = computed(() => [
  t('小满扶着沙发挪了几步。', 'Manman took a few steps along the sofa.'),
  t('我学小狗叫，小满也跟着学。', 'I barked like a puppy and Manman copied me.'),
  t('今天伸出手，指了指奶瓶。', 'Today Manman pointed at the bottle.'),
  t('再过几个月，可以怎么回应小满的手势？', 'How might we respond to pointing in a few months?'),
])
const english = [
  [
    'Cruise and pause for a toy',
    'Put a soft ball by the sofa. Wait for your baby to pause and reach for it.',
    'Watch for a pause and a reach toward the ball.',
    'Cruising along furniture',
  ],
  [
    'Take turns making sounds',
    'Face your baby, say a soft “ah”, then pause and wait.',
    'Listen for an “ah” or a similar sound in reply.',
    'Imitating sounds',
  ],
  [
    'Name the object they point to',
    'When your baby points at the bottle, smile, say “bottle” and gently tap it.',
    'Listen for part of the word or a little hum.',
    'Pointing',
  ],
  [
    'Put a word to a gesture',
    'When your baby points to a toy, smile, name it and pause for a reply.',
    'Watch for another point or a sound.',
    'Pointing',
  ],
]
export const response = computed(() => {
  if (!en.value) return records[story.value]
  const [goal, action, observe, basis] = english[story.value]
  return { goal, action, observe, basis }
})
export function init(demo = false) {
  const description = document.querySelector('meta[name="description"]')
  const chineseDescription = description.content
  watchEffect(() => {
    description.content = t(
      chineseDescription,
      demo
        ? 'Explore four scenes with Manman, from cruising at 11 months to a preview at 15 months. This demo uses fictional observations and saved Qwen responses.'
        : 'Sprout helps families turn observations and a baby’s age into a monthly play plan for ages 1 to 24 months.',
    )
    document.documentElement.lang = t('zh-CN', 'en')
    document.title = demo
      ? t('小芽使用示例 · 小满的成长计划', 'Sprout · Explore a sample plan')
      : t('小芽 · AI 育儿助手，定制每月成长计划', '小芽 Sprout · Monthly play plans for your baby')
    const url = new URL(location.href)
    if (en.value) url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    if (demo) url.searchParams.set('story', story.value)
    history.replaceState(null, '', url)
  })
}
