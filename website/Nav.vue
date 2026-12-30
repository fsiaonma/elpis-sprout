<script setup>
import { en, t, link, repo } from './story'
defineProps({ demo: Boolean })
</script>
<template>
  <header>
    <div class="shell topbar">
      <a class="brand" :aria-label="t('小芽官网首页', 'Sprout home')" :href="link(demo ? '../' : './')"
        ><img :src="demo ? '../site/icon.svg' : './site/icon.svg'" width="35" height="37" alt="" />{{
          t('小芽', 'Sprout')
        }}
        <small>{{ t('Sprout', '小芽') }}</small></a
      >
      <nav v-if="!demo">
        <a href="#example">{{ t('使用示例', 'Example') }}</a><a href="#features">{{
          t('核心能力', 'Features')
        }}</a>
        <a href="#start">{{ t('快速开始', 'Quick start') }}</a>
        <a class="demo-link" :href="link('demo/', 0)">{{ t('在线体验', 'Live Demo') }}</a>
        <a href="https://github.com/fsiaonma/elpis">Elpis</a>
      </nav>
      <div class="tools">
        <a :href="repo" class="github" aria-label="GitHub">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.23 1.84 1.23 1.07 1.83 2.81 1.3 3.5 1 .1-.78.41-1.31.76-1.61-2.67-.31-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.24-3.22-.12-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.3-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.18.78.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.93.43.38.81 1.11.81 2.24v3.3c0 .32.22.69.83.57A12 12 0 0 0 12 .5Z"
            />
          </svg>
          <span>GitHub</span></a
        >
        <div class="languages" role="group" :aria-label="t('切换语言', 'Language')">
          <button type="button" lang="zh-CN" :aria-pressed="!en" @click="en = false">中文</button>
          <button type="button" lang="en" aria-label="English" :aria-pressed="en" @click="en = true">
            En<span>glish</span>
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
