<script setup>
import App from '../../app/pages/App.vue'
import { en, t, link, init } from '../story'
import { parseObservation, preview } from './api'
init(true)
const storage = {
  getItem(k) {
    return this[k] ?? null
  },
  setItem(k, v) {
    this[k] = v
  },
  removeItem(k) {
    delete this[k]
  },
}
</script>
<template>
  <div class="demo-strip">
    <span>{{
      t('在线体验 · 模拟 AI，不上传，刷新即清空', 'Demo · Simulated AI. No uploads. Reload resets.')
    }}</span>
    <div>
      <button :aria-pressed="!en" @click="en = false">中文</button>
      <button aria-label="English" :aria-pressed="en" @click="en = true">EN</button>
    </div>
  </div>
  <App :sandbox="{ storage, home: link('../'), extract: parseObservation, preview }" />
</template>
<style>
.demo-strip {
  width: min(92%, 920px);
  margin: 8px auto 0;
  color: #625478;
  font-size: 13px;
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
.demo-strip div {
  display: flex;
  background: #ece6f7;
  border-radius: 22px;
  padding: 3px;
}
.demo-strip button {
  font-weight: 600;
  font-size: 13px;
  border-radius: 20px;
  min-width: 46px;
  height: 32px;
}
.demo-strip [aria-pressed='true'] {
  background: white;
  color: #653bb2;
  box-shadow: 0 2px 6px #391d7112;
}
a.brand,
a.primary {
  text-decoration: none;
}
@media (max-width: 460px) {
  .demo-strip {
    font-size: 12px;
  }
}
html:lang(en) .garden-copy .age-words {
  margin-left: 0.32em;
}
html:lang(en) .guide-copy,
html:lang(en) .guide-part,
html:lang(en) .garden-hint {
  font-family: system-ui, sans-serif;
}
@media (max-width: 600px) {
  html:lang(en) .garden-copy .age-words {
    display: block;
    margin-left: 0;
    font-size: 0.88em;
  }
  html:lang(en) .garden-copy h1 {
    font-size: 19px;
  }
  html:lang(en) .garden-copy .age-words strong {
    font-size: 1.1em;
  }
  html:lang(en) .quick-catch button {
    padding-inline: 6px;
    font-size: 12px;
  }
  html:lang(en) .guide-head h2 {
    font-size: 15px;
  }
}
@media print {
  .demo-strip {
    display: none;
  }
}
</style>
