<script setup>
import { ref, computed } from 'vue'
import Nav from './Nav.vue'
import Scene from './Scene.vue'
import Toy from '../app/pages/Toy.vue'
import { init, t, link, repo, install, story, notes, response } from './story'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Copy,
  Check,
  Sparkles,
  BookOpen,
  History,
  ShieldCheck,
  ChevronRight,
  Leaf,
} from 'lucide-vue-next'
init()
const copied = ref(false)
const code = ref()
async function copy() {
  try {
    await navigator.clipboard.writeText(install)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    const r = document.createRange()
    r.selectNodeContents(code.value)
    const sel = getSelection()
    sel.removeAllRanges()
    sel.addRange(r)
  }
}
const features = computed(() => [
  [
    History,
    t('记住已经会的事', 'Remember what changed'),
    t(
      '第一次扶站、后来扶走，家人确认过的变化会留在同一份档案里。记错了可以改。',
      'Keep the first pull to stand and the first sideways steps in one family history. Correct an entry whenever you need to.',
    ),
  ],
  [
    BookOpen,
    t('知道建议从哪来', 'See the evidence'),
    t(
      '展开一项建议，就能对照家里哪天记过什么、参考了哪个阶段的资料，以及下次可以留意什么。',
      'Open a suggestion to see the family observation, age reference and what to look out for next.',
    ),
  ],
  [
    ShieldCheck,
    t('由你决定分享什么', 'Choose what to share'),
    t(
      '家庭记录保存在运行小芽的电脑上。每次用云端千问前单独授权，也可以只记录。',
      'Records stay on the computer running Sprout. You choose when to use cloud AI, or just save the observation.',
    ),
  ],
])
</script>
<template>
  <Nav />
  <main class="shell">
    <section class="hero">
      <div class="intro">
        <div class="eyebrow">
          <Leaf />{{ t('适合 1–24 月龄 · 基于 Elpis', '1–24 MONTHS · BUILT ON ELPIS') }}
        </div>
        <h1>
          {{ t('小芽 · AI 育儿助手', '小芽 Sprout') }}<br /><em>{{
            t('定制每月成长计划', 'Monthly play plans')
          }}</em>
        </h1>
        <p>
          {{
            t(
              '用一句话记下宝宝的新变化。小芽结合月龄、宝宝已会的本领和家人的记录，告诉你今天怎么玩、下次留意什么。',
              'Share a new skill in one sentence. Sprout uses AI to turn your baby’s age and family observations into a game for today and a detail to watch for next time.',
            )
          }}
        </p>
        <div class="buttons">
          <a class="cta" :href="link('demo/', 0)">{{ t('在线体验', 'Try the demo') }} <ArrowRight /></a
          ><a class="ghost" href="#start">{{ t('本地运行', 'Run locally') }} <ArrowDown /></a>
        </div>
      </div>
      <Scene />
    </section>
    <section class="example" id="example">
      <div class="section-top">
        <div>
          <div class="kicker">{{ t('使用示例', 'Example') }}</div>
          <h2>{{ t('小满的 11 月龄', 'Meet Manman, 11 months') }}</h2>
        </div>
        <a class="textlink" :href="link('demo/', story)"
          >{{ t('查看完整示例', 'Explore the example') }} <ArrowUpRight
        /></a>
      </div>
      <div class="example-grid">
        <div class="notes">
          <button
            v-for="(line, i) in notes.slice(0, 3)"
            :key="i"
            :aria-pressed="story === i"
            @click="story = i"
          >
            <Toy :topic="['move', 'talk', 'food'][i]" /><span>{{ line }}</span
            ><ChevronRight />
          </button>
        </div>
        <div class="plan" aria-live="polite">
          <div class="tag"><Sparkles />{{ t('千问建议 · 示例回放', 'Qwen · Recorded example') }}</div>
          <h3>{{ response.goal }}</h3>
          <p>{{ response.action }}</p>
          <p class="observe">{{ response.observe }}</p>
        </div>
      </div>
      <p class="hint">
        {{
          t(
            '点选一条家庭记录，看看建议怎么变。示例使用虚构档案和预先生成的千问结果。',
            'Choose an observation to compare suggestions. These are saved Qwen responses for a fictional family.',
          )
        }}
      </p>
    </section>
    <section class="features" id="features">
      <div class="kicker">{{ t('核心能力', 'Features') }}</div>
      <h2>{{ t('每条建议，都能回到一次观察', 'Follow a suggestion back to its source') }}</h2>
      <div class="feature-grid">
        <article v-for="[icon, title, body] in features" :key="title">
          <component :is="icon" />
          <h3>{{ title }}</h3>
          <p>{{ body }}</p>
        </article>
      </div>
    </section>
    <section id="start" class="start">
      <div class="kicker">{{ t('快速开始', 'Quick start') }}</div>
      <h2>{{ t('在家里的电脑上运行小芽', 'Run Sprout at home') }}</h2>
      <p>
        {{
          t(
            '安装 Node.js 22.12+ 和 Git，打开终端运行下面的命令。',
            'With Node.js 22.12+ and Git installed, run this in a terminal.',
          )
        }}
      </p>
      <div class="command">
        <code ref="code">{{ install }}</code><button @click="copy">
          <Check v-if="copied" /><Copy v-else />{{ copied ? t('已复制', 'Copied') : t('复制', 'Copy') }}
        </button>
      </div>
      <p>
        {{ t('启动后打开', 'Then open') }}
        <a href="http://localhost:8044/view/sprout">localhost:8044/view/sprout</a
        >{{
          t(
            '，选择已满月龄。可以先用本地指南，配置千问后再生成个性化建议。',
            ' and choose your baby’s age. Use the guide right away, or connect Qwen for a personalized plan.',
          )
        }}
      </p>
      <a :href="repo + t('/blob/main/README.zh-CN.md#本机运行', '#quick-start')" class="textlink"
        >{{ t('查看千问配置与手机共享', 'Set up Qwen and family sharing') }}<ArrowUpRight
      /></a>
    </section>
  </main>
  <footer class="shell">
    <span>{{
      t(
        '小芽仅供家庭照护参考，不提供诊断或治疗。',
        'Sprout is for family use and does not provide diagnosis or treatment.',
      )
    }}</span><a href="https://github.com/fsiaonma/elpis"
      >{{ t('基于 Elpis 构建', 'Built on Elpis') }} <ArrowUpRight
    /></a>
  </footer>
</template>
