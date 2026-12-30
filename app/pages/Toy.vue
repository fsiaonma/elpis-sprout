<script setup lang="ts">
import type { Topic } from '../core/months'
defineProps<{ topic: Topic }>()
</script>
<template>
  <svg
    viewBox="0 0 56 56"
    aria-hidden="true"
    class="toy"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <g v-if="topic === 'move'" transform="rotate(-12 28 28)" stroke="#876142">
      <path d="M20 13q7 2 10-4l14 6v10q10 7 5 15H12Q6 35 12 29l7-3Z" fill="#ffba68" />
      <path d="M7 35h41q6 0 3 7q-1 4-10 4H13q-8 0-6-11Z" fill="#fff4da" />
      <path d="M6 35q1-13 14-10q7 1 8 10Z" fill="#fffbf0" />
      <path d="M22 22l7 3m-5-9 7 3" stroke="#fff" stroke-width="3" />
      <path d="m38 22 2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5Z" stroke="none" fill="#fff6d2" />
    </g>
    <g v-else-if="topic === 'hands'" stroke="#715783">
      <rect x="5" y="29" width="23" height="20" rx="5" fill="#a99be9" />
      <rect x="28" y="29" width="23" height="20" rx="5" fill="#ffb68e" />
      <path fill="#ffe18a" d="M14 24 25 8Q28 4 31 8l11 16Q44 29 39 29H17Q12 29 14 24Z" />
      <circle cx="39" cy="39" r="5" fill="#fff6ea" stroke="none" />
      <path d="M12 38v2m9-2v2m-6 1q2 3 3 0" stroke="#503f6a" />
    </g>
    <g v-else-if="topic === 'talk'" stroke="#497277">
      <path fill="#9adbd0" d="M8 25Q4 6 27 7Q49 7 48 24Q48 40 24 39L12 46L14 35Q9 32 8 25Z" />
      <path stroke="#334d58" d="M19 21v2m15-2v2m-11 2q4 6 7 0" />
      <path d="M40 48Q24 38 35 33Q39 31 41 36Q45 29 50 34Q55 39 40 48Z" fill="#ff9da1" stroke="#9b5769" />
    </g>
    <g v-else-if="topic === 'sleep'" stroke="#7861a0">
      <path fill="#c4b2f9" d="M46 35Q25 36 25 10Q26 4 20 7Q-2 17 10 39Q25 60 47 39Q50 35 46 35Z" />
      <path d="M13 28q2 5 6 1m4 6q2 5 6 1" stroke="#543e77" />
      <path d="M40 6l3 7 8 1-6 5 1 7-6-4-7 4 1-7-5-5 8-1Z" fill="#ffdb76" stroke="#c78942" />
    </g>
    <g v-else-if="topic === 'food'" stroke="#75624c" transform="rotate(17 28 28)">
      <path d="M18 17q0-5 5-6Q23 4 28 4Q33 4 33 11Q39 12 38 17" fill="#ffd69e" />
      <rect x="14" y="18" width="28" height="33" rx="8" fill="#fffbeb" />
      <path d="M15 34q6-4 13 0t13 0v10q0 6-7 6H22q-7 0-7-7Z" fill="#ffe495" stroke="none" />
      <rect x="12" y="15" width="32" height="8" rx="4" fill="#90d8cc" />
      <path d="M36 27h5m-4 5h3m-20 7v1m12-1v1m-9 1q3 4 6 0" />
    </g>
    <g v-else stroke="#974f64">
      <rect x="19" y="8" width="18" height="14" rx="4" fill="#ffd8cf" />
      <rect x="6" y="15" width="44" height="32" rx="9" fill="#ff9d9f" />
      <path d="M7 25q22 5 42 0" fill="none" />
      <circle cx="28" cy="31" r="12" fill="#fffbef" />
      <path d="M28 25v12m-6-6h12" stroke="#f47878" stroke-width="5" />
    </g>
  </svg>
</template>
