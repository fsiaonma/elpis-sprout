<script setup lang="ts">
import { Smartphone, ShieldCheck, RotateCcw } from 'lucide-vue-next'
defineProps<{ pin: string; problem: string }>()
defineEmits(['retry'])
</script>
<template>
  <main class="phoneEntry wrap">
    <h2 class="brand"><img src="../public/seed.svg" alt="" />小芽</h2>
    <div class="entryArt"></div>
    <section class="panel">
      <template v-if="problem"
        ><h2>暂时无法加入</h2>
        <p>{{ problem }}</p>
        <button class="primary" @click="$emit('retry')"><RotateCcw />重新配对</button></template
      >
      <template v-else-if="pin"
        ><h2>在家人的设备上确认</h2>
        <p>打开小芽的「手机共享」，核对这组数字。</p>
        <div class="verifyPin">
          <b class="pin">{{ pin }}</b
          ><span><i />等待家人确认 · 5 分钟内有效</span>
        </div>
        <p>没有看到相同数字？请家人点「输入手机配对码」，填入上面的六位数字。</p>
        <small><ShieldCheck /> 确认后，这里会自动打开家庭计划。</small></template
      >
      <template v-else
        ><h2><Smartphone /> 正在连接小芽…</h2></template
      >
    </section>
  </main>
</template>
