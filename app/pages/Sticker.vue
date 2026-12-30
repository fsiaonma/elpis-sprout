<script setup lang="ts">
defineProps<{ kind: string }>()
</script>
<template>
  <svg
    class="sticker"
    viewBox="0 0 80 80"
    aria-hidden="true"
    stroke-width="2.5"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <g v-if="kind === '保健'" stroke="#ab6648">
      <path d="M7 35Q19-1 54 8Q81 16 72 54Q61 77 31 73Q0 67 7 35" fill="#ffebd5" stroke="none" />
      <g transform="rotate(-8 40 40)">
        <rect x="18" y="20" width="43" height="42" rx="7" fill="#fffaf0" />
        <path d="M18 34V27Q18 20 25 20H54Q61 20 61 27V34Z" fill="#ff9476" />
        <path d="M29 16V25M49 16V25" stroke-width="4" />
        <path d="M39 42C31 34 23 45 39 54Q58 43 46 40Q43 39 39 42" fill="#fc7a5f" stroke="none" />
      </g>
      <path d="M63 44v11m-5-6h10" stroke="#eda537" stroke-width="3.5" />
    </g>
    <g v-else-if="kind === '吃饭'" stroke="#905c30">
      <circle cx="40" cy="40" r="35" fill="#fff1ce" stroke="none" />
      <path d="M40 38L54 17Q62 10 64 18L49 43" fill="#f4ad63" />
      <path d="M15 37Q40 32 65 37Q62 62 40 62Q17 62 15 37Z" fill="#ffca6e" />
      <path d="M16 37Q39 44 64 37" stroke="#b67330" fill="none" />
      <path d="M31 48v2m17-2v2m-13 2q4 5 9 0" fill="none" />
      <path d="M21 19l3 6m8-10v8m7-3l1 4" stroke="#e7a340" />
    </g>
    <g v-else-if="kind === '情绪'" stroke="#ac5c64">
      <circle cx="40" cy="40" r="35" fill="#ffeaeb" stroke="none" />
      <path d="M40 30C22 9 1 36 40 61C78 36 59 10 40 30Z" fill="#ff9d99" />
      <path d="M30 37v2m19-2v2m-14 2q4 5 9 0" fill="none" />
    </g>
    <g v-else-if="kind === '安全'" stroke="#326f63">
      <path d="M5 39C5-5 75-5 74 42Q72 78 35 74Q0 69 5 39" fill="#ddf2e3" stroke="none" />
      <path d="M20 34V58L60 60V32L40 18Z" fill="#fff5cf" />
      <path d="M16 34L38 15Q40 13 43 15L65 35L60 40L40 23L20 40Z" fill="#75c7a0" />
      <path d="M30 58V46Q36 38 42 46V58" fill="#edac66" />
      <path d="M54 39L67 44Q68 59 54 65Q41 58 42 44Z" fill="#61b78e" />
      <path d="M49 51l4 4 7-8" stroke="white" fill="none" stroke-width="3" />
    </g>
    <g v-else-if="['观察', '认知', '沟通'].includes(kind)" stroke="#587397">
      <path d="M8 25C30-11 81 9 73 49C66 87 3 81 5 41Z" fill="#e2effc" stroke="none" />
      <path d="M25 47L17 57L19 43Q1 17 36 16Q62 18 56 37Q52 51 25 47" fill="#fffdfa" />
      <path d="M58 58L66 64L63 52Q77 29 49 31Q29 33 33 50Q39 62 58 58" fill="#9bc7f2" />
      <path d="M41 44h1m6 0h1m6 0h1" stroke-width="3.4" />
      <path d="M24 29q5 6 10-1" fill="none" />
    </g>
    <g v-else stroke="#94612d">
      <circle cx="40" cy="43" r="27" fill="#ffc753" />
      <path d="M13 43Q36 47 67 36M40 16Q21 45 48 69" fill="none" stroke="#fff2d9" stroke-width="6" />
      <path d="M8 14l6 8m5-17l3 10m37-2l7-7" stroke="#eeb04e" stroke-width="3" />
    </g>
  </svg>
</template>
