<script setup>
import { computed, ref, watch } from 'vue'
import Nav from '../Nav.vue'
import { init, story, notes, response, t, link } from '../story'
import Buddy from '../../app/pages/Buddy.vue'
import Toy from '../../app/pages/Toy.vue'
import { ArrowRight, ArrowUpRight, RotateCcw, Check, Sparkles, ChevronDown } from 'lucide-vue-next'
init(true)
const show = ref(false)
const memory = ref(false)
watch(story, () => {
  show.value = false
  memory.value = false
})
const month = computed(() => (story.value === 3 ? 15 : 11))
const chapters = computed(() => [
  t('扶着走', 'Cruising'),
  t('学发音', 'Sounds'),
  t('指东西', 'Pointing'),
  t('15 月龄', '15 months'),
])
const source = computed(() => (story.value === 3 ? '15-months' : '1-year'))
const past = computed(
  () =>
    [
      t(
        '先从一条观察开始。小满扶着家具挪步，家里还没记过独走。',
        'Start with a specific observation. Manman cruises along furniture. There is no record of independent walking.',
      ),
      t(
        '小满已经开始扶走。家人今天补充了一条语言记录，可以在“语言沟通”里看新的玩法。',
        'Cruising is still in the family history. A new observation now gives us a way to play with sounds.',
      ),
      t(
        '家人更新了记录，这次小满用手指表达想要什么。看看怎么接着小满的手势，说出物品的名字。',
        'The family updated the record. Now that Manman points, the language activity shifts from echoing sounds to naming things.',
      ),
      t(
        '沿用 11 月龄时确认的指物记录，提前看看如何回应。预览不会把小满的实际月龄改成 15，也不会把新能力记成已学会。',
        'The preview reuses the pointing observation from 11 months. It keeps Manman’s actual age and never records a future skill as learned.',
      ),
    ][story.value],
)
</script>
<template>
  <Nav demo />
  <main class="walkthrough shell">
    <div class="line">
      <strong>{{ t('使用示例', 'Walkthrough') }}</strong><small>{{
        t('虚构家庭 · 千问结果回放 · 不上传数据', 'Fictional family · Recorded Qwen output · No uploads')
      }}</small>
    </div>
    <div class="banner">
      <div>
        <h1>{{ t('小满', 'Manman') }} <em>11</em> {{ t('个月', 'months') }}</h1>
        <p>
          {{
            story === 3
              ? t('正在预览 15 月龄', 'Previewing 15 months')
              : t('今天又有了一个小变化', 'A little change today')
          }}
        </p>
      </div>
      <Buddy :aria-label="t('和小芽打招呼', 'Say hello to Sprout')" :celebrate="story + (show ? 8 : 0)" />
    </div>
    <div class="chapters" role="group" :aria-label="t('示例场景', 'Scenarios')">
      <button v-for="(item, i) in chapters" :key="i" :aria-pressed="story === i" @click="story = i">
        <span>{{ i + 1 }}</span>{{ item }}
      </button>
    </div>
    <section class="paper" aria-live="polite">
      <div class="line">
        <b>{{ story === 3 ? t('家人的问题', 'Family question') : t('家人的记录', 'Family note') }}</b><small
          >{{ story + 1 }} / 4</small
        >
      </div>
      <blockquote>“{{ notes[story] }}”</blockquote>
      <div class="fact">
        <Check />{{ story === 3 ? t('沿用 11 月龄记录', 'From 11 months') : t('识别到', 'Observation') }} ·
        {{ response.basis }}
      </div>
      <template v-if="!show">
        <p>{{ past }}</p>
        <button class="cta" @click="show = true">
          <Sparkles />{{
            story === 3
              ? t('查看 15 月龄预览', 'See the preview')
              : t('确认，查看千问建议', 'Confirm and see suggestion')
          }}
        </button>
      </template>
      <template v-else>
        <div class="result">
          <div class="tag">
            <Toy :topic="story ? 'talk' : 'move'" />{{
              story ? t('语言沟通', 'Communication') : t('大动作', 'Movement')
            }}
            · {{ month }} {{ t('月龄', 'months') }}
          </div>
          <h2>{{ response.goal }}</h2>
          <h4>
            {{
              story === 3 ? t('届时可以试试', 'Something to try later') : t('今天怎么做', 'Try this today')
            }}
          </h4>
          <p>{{ response.action }}</p>
          <h4>{{ t('下次留意', 'Next time, look for') }}</h4>
          <p>{{ response.observe }}</p>
        </div>
        <button class="why" @click="memory = !memory" :aria-expanded="memory">
          {{ t('为什么这样建议？', 'Why this suggestion?') }} <ChevronDown />
        </button>
        <div v-if="memory" class="evidence">
          <p>{{ past }}</p>
          <a
            class="textlink"
            :href="'https://www.cdc.gov/act-early/milestones/' + source + '.html'"
            target="_blank"
            rel="noopener noreferrer"
            >{{
              story === 3
                ? t('CDC · 15 月龄参考', 'CDC · 15 months')
                : t('CDC · 周岁观察参考', 'CDC · 1 year')
            }}
            <ArrowUpRight
          /></a>
          <small>{{
            t(
              '分龄资料用于参考。具体玩法来自千问对虚构记录的回复节选。',
              'Age references provide context. Play ideas are excerpts from a Qwen test with fictional observations.',
            )
          }}</small>
        </div>
        <button v-if="story < 3" class="cta" @click="story++">
          {{ t('下一步', 'Next') }} · {{ chapters[story + 1] }}<ArrowRight />
        </button>
        <button v-else class="ghost" @click="story = 0">
          <RotateCcw />{{ t('从头体验', 'Start again') }}
        </button>
      </template>
    </section>
    <p class="end">
      {{
        t(
          '示例只演示记录与陪玩，不做发育评估。',
          'This example demonstrates play ideas, not a developmental assessment.',
        )
      }}
      <a :href="link('../') + '#start'" class="textlink"
        >{{ t('运行自己的小芽', 'Run Sprout at home') }} <ArrowRight
      /></a>
    </p>
  </main>
</template>
<style scoped>
.walkthrough {
  width: min(92%, 700px);
  min-height: 100vh;
  padding: 36px 0 80px;
}
.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.line small,
.evidence small,
.end {
  color: var(--sub);
  font-size: 14px;
}
.banner {
  background:
    radial-gradient(ellipse at 100% 100%, #fff2c7, transparent 52%), linear-gradient(162deg, #e5e1ff, #ffe6e8);
  border-radius: 28px;
  position: relative;
  display: flex;
  align-items: center;
  margin: 16px 0 22px;
  min-height: 180px;
  padding: 18px 5%;
}
.banner > div {
  max-width: 61%;
}
.banner .buddy {
  width: min(38%, 223px);
  right: 3%;
}
h1 {
  font-size: clamp(21px, 5.8vw, 35px);
  margin: 0 0 6px;
}
em {
  font-size: 1.2em;
}
.banner p {
  font-size: 15px;
  max-width: 90%;
}
.chapters {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}
.chapters button {
  display: flex;
  justify-content: center;
  min-height: 47px;
  font-size: 15px;
  color: var(--sub);
  border-radius: 16px;
  font-weight: 650;
}
.chapters button[aria-pressed='true'] {
  background: #eae2ff;
  color: #5e3fac;
}
.chapters button span {
  border-radius: 50%;
  background: #fff;
  min-width: 22px;
  line-height: 22px;
  font-size: 12px;
}
.paper {
  background: white;
  border: 1px solid var(--line);
  border-radius: 28px;
  margin: 15px 0;
  padding: 32px;
  box-shadow: 0 8px 45px #6243840c;
}
blockquote {
  margin: 14px 0;
  font-size: 21px;
  font-weight: 650;
}
.fact {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #21785a;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 18px;
}
.cta,
.ghost {
  margin-top: 24px;
  width: 100%;
}
.result {
  background: #f8f5ff;
  padding: 22px 24px;
  border-radius: 20px;
}
.result .toy {
  width: 37px;
}
h2 {
  font-size: 23px;
}
h4 {
  margin: 16px 0 2px;
  color: #7051be;
}
.result p {
  color: var(--ink);
}
.why {
  margin-top: 17px;
  color: var(--violet);
}
.why[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.evidence small {
  display: block;
}
.evidence p,
.textlink {
  margin: 9px 0;
}
.end {
  text-align: center;
}
@media (max-width: 600px) {
  .walkthrough {
    padding-top: 16px;
  }
  .line {
    gap: 2px;
  }
  .line small {
    font-size: 12px;
  }
  .banner {
    min-height: 117px;
    border-radius: 21px;
    margin: 12px 0;
  }
  .banner p {
    font-size: 13px;
    max-width: 51vw;
  }
  .chapters button {
    font-size: 13px;
    min-height: 42px;
  }
  .chapters button span {
    display: none;
  }
  .paper {
    padding: 19px;
    margin-top: 10px;
    border-radius: 22px;
  }
  blockquote {
    font-size: 18px;
  }
  .result {
    padding: 16px;
  }
  .result h2 {
    font-size: 20px;
  }
}
</style>
