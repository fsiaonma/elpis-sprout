<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, LockKeyhole, ChevronDown, ChevronUp } from 'lucide-vue-next'
import Buddy from './Buddy.vue'
defineProps<{ busy: boolean; legacy: boolean; home?: string }>()
const emit = defineEmits(['create', 'example', 'join', 'migrate'])
const birth = ref(''),
  nickname = ref(''),
  region = ref('cn'),
  code = ref(''),
  all = ref(false),
  date = ref(false)
function start(months?: number) {
  emit('create', {
    region: region.value,
    nickname: nickname.value,
    ...(months ? { months } : { birth: birth.value }),
  })
}
</script>
<template>
  <main class="startFamily">
    <div class="intro">
      <a v-if="home" class="brand" :href="home"><img src="../public/seed.svg" alt="" />小芽</a>
      <div v-else class="brand"><img src="../public/seed.svg" alt="" />小芽</div>
      <Buddy aria-label="和小芽打招呼" />
    </div>
    <section>
      <h1>宝宝几个月啦？</h1>
      <p v-if="legacy">有旧记录？先点下方「迁移旧版资料」，新建会从空白开始。</p>
      <p v-else>{{ date ? '支持 1～24 月龄，按生日自动更新。' : '选择已满月龄，查看 1～24 月龄指南。' }}</p>
      <template v-if="!date">
        <div class="pick-age">
          <button
            v-for="n in all ? Array.from({ length: 24 }, (_, i) => i + 1) : [1, 6, 11, 12]"
            :key="n"
            :disabled="busy"
            @click="start(n)"
            :aria-label="n + ' 个月'"
          >
            <b>{{ n }}</b>个月
          </button>
        </div>
        <div class="alternate-age">
          <button @click="all = !all">
            {{ all ? '收起' : '更多月龄' }}<component :is="all ? ChevronUp : ChevronDown" />
          </button>
          <button @click="date = true">用生日自动更新</button>
        </div>
      </template>
      <template v-else>
        <label>出生日期<input type="date" v-model="birth" /></label>
        <button class="primary" :disabled="busy || !birth" @click="start()">
          查看月龄指南<ArrowRight />
        </button>
        <button class="link" @click="date = false">返回选月龄</button>
      </template>
      <details class="optional">
        <summary>小名与地区 · {{ region === 'cn' ? '中国大陆' : '其他地区' }}</summary>
        <label>小名（选填）<input v-model.trim="nickname" maxlength="8" placeholder="不用真实姓名" /></label>
        <label
          >地区<select v-model="region">
            <option value="cn">中国大陆</option>
            <option value="other">其他地区</option>
          </select></label
        >
      </details>
      <div class="alternates">
        <details v-if="!home">
          <summary>加入已有家庭</summary>
          <input type="password" v-model.trim="code" autocomplete="off" placeholder="邀请码或恢复码" />
          <button class="link" :disabled="busy || code.length !== 64" @click="emit('join', code)">
            加入家庭
          </button>
        </details>
        <button class="link" :disabled="busy" @click="emit('example')">体验示例</button>
      </div>
      <button v-if="legacy" class="link" @click="emit('migrate')">迁移旧版资料</button>
      <small v-if="home"><LockKeyhole />请用虚构资料，刷新即清空</small
      ><small v-else><LockKeyhole />存在家庭电脑，使用云端 AI 前会先问你</small>
    </section>
  </main>
</template>
<style scoped>
.startFamily {
  width: min(92%, 458px);
  margin: clamp(16px, 6vh, 80px) auto 30px;
  border-radius: 34px;
  overflow: hidden;
  box-shadow: 0 18px 64px #61508713;
  background: #fff;
  border: 1px solid white;
  padding: 0;
}
.intro {
  position: relative;
  height: 176px;
  background: var(--sky);
}
.intro:after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: -10%;
  width: 120%;
  height: 17px;
  border-radius: 50% 50% 0 0;
  background: #fff;
}
.intro .buddy {
  width: 215px;
  right: 5%;
  top: 51%;
  z-index: 1;
}
.brand {
  position: absolute;
  left: 7%;
  top: 19%;
}
section {
  padding: 14px 7% 24px;
}
h1 {
  color: var(--ink);
  font-size: 26px;
  letter-spacing: 0.02em;
  margin: 0;
}
p,
small {
  color: var(--sub);
  line-height: 1.6;
}
p {
  font-size: 15px;
  margin: 8px 0 20px;
}
.pick-age {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 9px;
}
.pick-age button {
  padding: 10px 1px 11px;
  border-radius: 20px;
  flex-direction: column;
  gap: 1px;
  background: #e7f6ee;
  color: #2c6c5c;
  font-size: 13px;
  border-bottom: 3px solid #c5e5d8;
}
.pick-age button:nth-child(4n + 2) {
  background: #f1ebff;
  color: #6651aa;
  border-color: #ded2f8;
}
.pick-age button:nth-child(4n + 3) {
  background: #fff0db;
  color: #a55a22;
  border-color: #f7dbb5;
}
.pick-age button:nth-child(4n) {
  background: #ffecef;
  color: #b24e68;
  border-color: #fad2de;
}
.pick-age button:hover {
  translate: 0 -3px;
}
.pick-age b {
  font-size: 25px;
  font-weight: 750;
  line-height: 1.3;
}
.alternate-age,
.alternates,
label {
  display: flex;
  gap: 8px;
  justify-content: space-between;
  align-items: center;
}
.alternate-age {
  margin: 7px 0 2px;
}
.alternate-age button,
summary,
.alternates button {
  font-size: 14px;
  min-height: 44px;
  color: var(--green);
  font-weight: 550;
}
summary {
  line-height: 44px;
  cursor: pointer;
}
.optional summary {
  color: var(--sub);
  font-size: 13px;
  font-weight: 400;
}
svg {
  width: 15px;
}
label {
  margin: 10px 0;
}
input,
select {
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 12px;
  min-width: 0;
  width: 64%;
  background: white;
}
.alternates {
  align-items: baseline;
  border-top: 1px solid var(--line);
  padding: 6px 0;
}
.alternates details {
  min-width: 0;
}
.alternates input {
  width: 100%;
}
.link {
  white-space: nowrap;
}
small {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 12px;
  margin-top: 8px;
}
@media (max-width: 400px) {
  .intro {
    height: 148px;
  }
  .intro .buddy {
    width: 175px;
    right: 2%;
  }
  section {
    padding-inline: 6%;
  }
  h1 {
    font-size: 23px;
  }
  p {
    font-size: 14px;
  }
  .pick-age {
    gap: 6px;
  }
}
</style>
