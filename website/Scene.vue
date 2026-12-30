<script setup>
import { t } from './story'
import Buddy from '../app/pages/Buddy.vue'
</script>
<template>
  <div class="scene">
    <svg
      viewBox="0 0 590 460"
      class="meadow"
      aria-hidden="true"
      fill="none"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <defs>
        <linearGradient id="dawn" x1=".2" y1="0" x2=".6" y2="1">
          <stop stop-color="#e3dcff" />
          <stop offset=".66" stop-color="#ffe5df" />
          <stop offset="1" stop-color="#fff1b7" />
        </linearGradient>
        <linearGradient id="hill" x1=".3" y1="0" x2=".55" y2="1">
          <stop stop-color="#deedac" />
          <stop offset="1" stop-color="#a9d899" />
        </linearGradient>
        <linearGradient id="sun" x2=".1" y2="1">
          <stop stop-color="#ffe484" />
          <stop offset="1" stop-color="#ffbd5f" />
        </linearGradient>
        <path id="cloud" d="M0 29Q0 17 14 17C13 4 42-13 50 14Q68 10 69 25Q85 24 85 30H0" fill="#fffefa" />
        <g id="flower">
          <path
            d="M1 20Q2 9 0 0M1 15Q-7 5-10 11Q-9 17 1 15"
            stroke="#58986e"
            stroke-width="2"
            fill="#65af7c"
          />
          <path d="M0 0v-7M0 0l7-2M0 0l5 6M0 0l-5 6M0 0l-7-2" stroke="#fffdf4" stroke-width="8" />
          <circle r="4.4" fill="#ffbf46" />
        </g>
        <g id="grass" stroke="#89be76" stroke-width="3"><path d="M-6 0l-4-7M0 0l2-9M6 0l4-5" /></g>
        <g id="leaves">
          <path d="M0 0C-6-56 27-94 41-85C55-75 24-21 0 0" fill="#74bd94" />
          <path d="M2-2Q17-42 32-64" stroke="#528e73" stroke-width="4" />
        </g>
        <clipPath id="land">
          <path
            d="M58 334C-2 191 159 25 302 39C438 40 559 133 552 268Q557 334 508 384C428 445 113 447 58 334Z"
          />
        </clipPath>
      </defs>
      <g clip-path="url(#land)">
        <rect width="590" height="460" fill="url(#dawn)" />
        <use href="#cloud" transform="translate(110 103) scale(.94)" opacity=".83" />
        <use href="#cloud" transform="translate(389 153) scale(.62)" />
        <use href="#cloud" transform="translate(20 210) scale(1.14)" opacity=".62" />
        <path d="M0 290Q121 228 267 308Q405 207 598 257V410H0" fill="#f7eab4" />
        <path d="M0 252Q167 266 274 344Q400 240 590 284V410H0" fill="#f5d5ab" />
        <path d="M0 328Q135 273 260 323Q488 301 605 263V460H0" fill="url(#hill)" />
        <path d="M-3 417Q176 295 603 359V485H-3" fill="#e6efb5" />
        <path d="M102 412Q193 398 320 410T560 380V475H90" fill="#d4e8ad" />
        <use href="#grass" x="155" y="321" />
        <use href="#grass" x="467" y="375" />
        <use href="#grass" x="395" y="400" />
        <use href="#grass" x="192" y="399" />
      </g>
      <g transform="translate(469 92) rotate(-12)">
        <path
          stroke="#ffbd63"
          stroke-width="5"
          d="M0-49v-14M36-36l10-10M50 0h12M36 36l9 9M0 50v9M-36 36l-9 9M-50 0h-11M-36-36l-7-7"
        />
        <circle fill="url(#sun)" r="39" />
        <path d="M-12-4v4M12-4v4M-5 5q5 7 10 0" stroke="#986039" stroke-width="3.2" />
        <path d="M-23 6h5m36 0h5" stroke="#ff9e66" stroke-width="6" />
      </g>
      <use href="#cloud" transform="translate(462 109) scale(1.28)" />
      <g transform="translate(107 352)">
        <use href="#leaves" transform="rotate(-66) scale(1.07)" />
        <use href="#leaves" transform="rotate(-24) scale(.81)" />
        <use href="#leaves" transform="rotate(-94) scale(.76)" />
        <use href="#flower" x="-10" y="-21" />
        <use href="#flower" transform="translate(21 -9) scale(.68)" />
      </g>
      <g transform="translate(503 368)">
        <use href="#leaves" transform="rotate(10) scale(1.07)" />
        <use href="#leaves" transform="rotate(-38) scale(.8)" />
        <use href="#leaves" transform="rotate(33) scale(.72)" />
        <use href="#flower" x="-10" y="-26" />
        <use href="#flower" transform="translate(13 -17) scale(.75)" />
      </g>
      <use href="#flower" transform="translate(222 385) rotate(22) scale(.78)" />
      <use href="#flower" transform="translate(244 395) rotate(-13) scale(.52)" />
      <path
        stroke="#a88466"
        stroke-width="2.4"
        stroke-dasharray="3 8"
        d="M4 179Q40 195 65 165C105 122 40 122 63 156Q79 185 112 156"
      />
      <g transform="translate(125 143) rotate(-25)" stroke="#905932" stroke-width="2.4">
        <path d="M1-5C-26-10-7-36 1-12Q7-26 14-18Q19-6 1-5" fill="#fffdf7" />
        <ellipse rx="16" ry="11" fill="#ffcc55" />
        <path d="M-9-8q-6 9 0 16M-1-10Q-6 0-1 10" stroke-width="4" />
        <circle cx="9" cy="-1" r="2" fill="#784737" stroke="none" />
      </g>
      <g transform="translate(105 382) rotate(-10)" stroke-width="3">
        <rect width="44" height="42" x="0" y="-42" rx="8" fill="#ffac88" stroke="#c67557" />
        <path d="M22-12Q4-24 14-29Q19-31 22-26Q30-34 32-25Q33-20 22-12" fill="#fff1cd" />
      </g>
      <g transform="translate(442 373) rotate(18)">
        <circle r="26" fill="#ffd66e" stroke="#c68842" stroke-width="3" />
        <path d="M-17-18Q-3 0-17 18M17-18Q3 0 17 18" stroke="#fff5d0" stroke-width="5" />
      </g>
    </svg>
    <Buddy :aria-label="t('和小芽打招呼', 'Say hello to Sprout')" />
  </div>
</template>
