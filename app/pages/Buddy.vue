<script setup lang="ts">
import { ref, onUnmounted, watch } from 'vue'
const props = defineProps<{ celebrate?: number; listening?: boolean }>()
const hello = ref(false)
let timer: number
function wave() {
  clearTimeout(timer)
  hello.value = true
  timer = window.setTimeout(() => (hello.value = false), 1800)
}
watch(() => props.celebrate, wave)
onUnmounted(() => clearTimeout(timer))
</script>
<template>
  <button class="buddy" type="button" aria-label="和小芽打招呼" :class="{ hello, listening }" @click="wave">
    <svg aria-hidden="true" viewBox="0 0 288 219" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        <linearGradient id="skin" x1="0" y1="0" x2=".12" y2="1">
          <stop stop-color="#fff0d9" />
          <stop offset=".6" stop-color="#ffdfc3" />
          <stop offset="1" stop-color="#ffc5a5" />
        </linearGradient>
        <linearGradient id="romper" x2=".3" y2="1">
          <stop stop-color="#cab8ff" />
          <stop offset="1" stop-color="#9675df" />
        </linearGradient>
        <linearGradient id="gold" x1=".3" x2=".7" y2="1">
          <stop stop-color="#fff193" />
          <stop offset="1" stop-color="#ffbd47" />
        </linearGradient>
        <radialGradient id="pink">
          <stop stop-color="#ff9183" stop-opacity=".82" />
          <stop offset="1" stop-color="#ff9982" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse fill="#7765ab" opacity=".14" cx="148" cy="201" rx="92" ry="9" />
      <g stroke="#694543" stroke-width="3.6" fill="url(#skin)">
        <g class="waver">
          <path
            d="M187 139Q204 137 217 123C214 120 211 111 213 108Q216 104 222 110L223 100C224 94 232 94 232 101L233 105Q236 94 241 97Q245 99 241 108C246 101 254 105 248 113C256 109 259 116 252 122Q247 128 238 132Q229 152 205 160L188 163Z"
          />
          <path d="M222 111q9 1 10 8" fill="none" stroke="#e69676" stroke-width="2.4" />
          <path d="M255 89l5-9m4 19 11-6m-8 17 11 1" fill="none" stroke="#9967ad" stroke-width="3" />
        </g>
        <path
          d="M112 125Q90 129 84 159L105 166L102 182L195 183L196 161Q214 165 215 159Q212 140 199 132L175 122Z"
          fill="#fff9ed"
        />
        <path
          d="M120 130L115 159Q98 157 91 170Q82 199 128 201H175Q204 203 211 186C214 168 204 159 188 159L183 129L170 133L172 151Q150 156 130 151L133 131Z"
          fill="url(#romper)"
        />
        <path
          d="M136 166H168V171Q168 186 152 186Q136 186 136 171Z"
          fill="#ad93ee"
          stroke="#7555ab"
          stroke-width="2"
        />
        <path d="M153 178q-10-6-6-9 3-2 6 1 3-3 6-1 4 3-6 9" fill="#fff5d6" stroke="none" />
        <g fill="#ffda7a" stroke-width="2.1">
          <circle cx="123" cy="153" r="4.1" />
          <circle cx="180" cy="153" r="4.1" />
        </g>
        <path
          d="M105 170C86 155 74 175 87 193Q94 205 110 204C127 201 124 184 105 170ZM192 173Q209 155 220 168C234 184 212 209 191 204Q175 200 192 173Z"
        />
        <g stroke="none" fill="#fcac95">
          <ellipse cx="102" cy="187" rx="8" ry="10" transform="rotate(-36 102 187)" />
          <ellipse cx="205" cy="187" rx="8.8" ry="10.5" transform="rotate(32 205 187)" />
        </g>
        <path stroke-width="2" stroke="#b66d5d" d="M214 166l-2 4m9 0-3 4m6 3-3 2" />
      </g>
      <g class="round-head">
        <g stroke="#694543" stroke-width="3.8" fill="url(#skin)">
          <path
            d="M79 86C61 74 53 111 82 113C95 141 186 154 208 113C237 111 228 78 211 86C209 47 186 25 146 25C104 25 82 50 79 86Z"
          />
          <path d="M79 98Q74 90 71 98M211 98Q215 90 219 98" stroke="#cd785e" stroke-width="2.6" fill="none" />
          <path
            d="M139 47C119 45 115 26 126 21Q136 16 140 26Q131 22 131 29C131 38 150 36 149 22Q149 17 144 13C160 15 166 39 139 47Z"
            fill="#80553e"
            stroke-width="3"
          />
          <path d="M107 49l-5 5m8 0-3 3" stroke="white" opacity=".7" />
          <path d="M99 74q6-6 14-4m54 0q8-2 14 4" stroke-width="3" fill="none" />
        </g>
        <g stroke="#46724d" stroke-width="2.8">
          <path d="M154 29Q166 21 166 14" fill="none" />
          <path d="M164 22Q146 20 147 5Q166 4 164 22" fill="#a5d86b" />
          <path d="M164 22Q169 2 189 7Q184 26 164 22" fill="#64bc83" />
        </g>
        <ellipse cx="100" cy="108" rx="23" ry="14" fill="url(#pink)" />
        <ellipse cx="181" cy="108" rx="23" ry="14" fill="url(#pink)" />
        <path stroke="#ed887a" stroke-width="2.5" d="M96 106l-3 4m11-4-3 4m76-4-3 4m11-4-3 4" />
        <g class="eyes" fill="#503338">
          <ellipse cx="109" cy="92" rx="6.9" ry="8.9" />
          <ellipse cx="170" cy="92" rx="6.9" ry="8.9" />
          <g fill="white">
            <circle cx="107" cy="89" r="2.6" />
            <circle cx="168" cy="89" r="2.6" />
          </g>
        </g>
        <path class="joy" d="M100 94q8-14 17 0m44 0q8-14 17 0" stroke="#533a38" stroke-width="4" />
        <path d="M138 99q2-2 4 0" stroke="#dc8773" stroke-width="2.5" />
        <path
          d="M127 107Q140 112 153 107C151 129 129 129 127 107Z"
          fill="#9c434a"
          stroke="#623536"
          stroke-width="3"
        />
        <path d="M132 117q8-6 16 0Q140 127 132 117" fill="#ff9292" />
        <path d="M136 110h8v2q-4 3-8 0Z" fill="#fff9ef" />
      </g>
      <g transform="translate(5 24) scale(.85) rotate(-13 84 158)">
        <path
          d="M78 118Q84 106 91 118L103 138L125 142Q137 144 128 155L112 172L115 195Q116 207 104 201L84 191L62 201Q50 205 52 193L55 171L39 155Q30 143 45 141L66 138Z"
          fill="url(#gold)"
          stroke="#a26434"
          stroke-width="3.5"
        />
        <path d="M51 149l13-2m8-5 10-18" stroke="#fffbd9" stroke-width="5" />
        <path stroke="#714d46" stroke-width="4.5" d="M71 159v3m24-3v3" />
        <path d="M79 165q4 6 9 0" stroke="#714d46" stroke-width="2.5" />
        <path d="M62 167h6m30 0h6" stroke="#ff976d" stroke-width="5" />
      </g>
      <path
        d="M111 147C102 143 93 143 90 151C86 161 96 168 105 167Q115 166 118 161"
        stroke="#714d46"
        stroke-width="3.5"
        fill="url(#skin)"
      />
      <g class="glints" fill="#ffcb57" stroke="#e4a747" stroke-width="1.7">
        <path
          d="M50 49Q52 66 65 67Q52 69 50 85Q47 70 34 67Q47 65 50 49ZM233 56Q235 66 244 67Q235 69 233 80Q231 69 223 67Q231 65 233 56Z"
        />
        <circle cx="17" cy="127" r="4" />
        <circle cx="264" cy="61" r="3" />
      </g>
      <g class="heart">
        <path
          d="M37 110C-7 93 17 65 32 85C45 62 66 88 37 110Z"
          fill="#ff8493"
          stroke="#b5616e"
          stroke-width="2.8"
        />
        <path d="M20 91q0-6 5-5" stroke="#fff" stroke-width="3" />
      </g>
    </svg>
  </button>
</template>
<style scoped>
.buddy {
  display: block;
  position: absolute;
  right: 5%;
  width: 31%;
  top: 50%;
  translate: 0 -50%;
  padding: 0;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.buddy svg {
  width: 100%;
  height: auto;
  overflow: visible;
}
.buddy:active {
  transform: scale(0.96);
}
.round-head,
.waver,
.eyes,
.glints,
.heart {
  transform-box: fill-box;
}
.round-head {
  transform-origin: 45% 85%;
  transition: transform 0.4s;
}
.waver {
  transform-origin: 15% 84%;
}
.eyes {
  transform-origin: center;
  animation: blink 5.4s infinite;
}
.joy,
.heart,
.hello .eyes {
  display: none;
}
.hello .heart,
.hello .joy {
  display: block;
}
.hello .waver {
  animation: wave 0.3s ease-in-out 5 alternate;
}
.hello .round-head,
.listening .round-head {
  transform: rotate(-7deg) translateY(-3px);
}
.hello .heart {
  transform-origin: center;
  animation: pop 0.42s ease-out both;
}
.glints {
  animation: glow 3.2s ease-in-out infinite alternate;
  transform-origin: center;
}
@keyframes wave {
  from {
    transform: rotate(-16deg);
  }
  to {
    transform: rotate(16deg);
  }
}
@keyframes blink {
  0%,
  91%,
  96%,
  100% {
    transform: scaleY(1);
  }
  94% {
    transform: scaleY(0.06);
  }
}
@keyframes glow {
  to {
    opacity: 0.68;
    transform: translateY(-4px);
  }
}
@keyframes pop {
  0% {
    transform: scale(0.3);
  }
  65% {
    transform: scale(1.15);
  }
  100% {
    transform: scale(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .buddy * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
