<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  Check,
  Smartphone,
  Laptop,
  ChevronRight,
  UsersRound,
  BookOpen,
  Copy,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-vue-next'
import curl from '$elpisCurl'
const props = defineProps<{ network: any; id: string; title: string; busy: boolean; demo: boolean }>()
const emit = defineEmits(['approve', 'manage', 'refresh'])
const selected = ref('carer')
const roles = [
  {
    id: 'carer',
    label: '家人照护',
    icon: UsersRound,
    summary: '可记变化、换班和完成任务，仅限当前宝宝，7 天有效。',
  },
  { id: 'brief', label: '只看简报', icon: BookOpen, summary: '只能查看当前宝宝的交接简报，30 分钟有效。' },
  {
    id: 'guardian',
    label: '我的手机',
    icon: Smartphone,
    summary: '监护人可管理、分享和删除全家所有宝宝的资料，90 天有效。仅限可信设备。',
  },
]
const manual = ref(false),
  code = ref(''),
  requests = ref<{ pin: string; expires: number }[]>([]),
  copied = ref(false),
  clock = ref(Date.now()),
  offline = ref(false)
const seconds = computed(() => Math.max(0, Math.ceil((props.network.expires - clock.value) / 1000)))
const ttl = computed(
  () => Math.floor(seconds.value / 60) + ' 分 ' + String(seconds.value % 60).padStart(2, '0') + ' 秒',
)
let timer: number,
  pending = false
async function poll() {
  clock.value = Date.now()
  if (pending || !seconds.value || document.hidden || manual.value) return
  pending = true
  try {
    const r = await curl({
      url: '/api/sprout',
      timeout: 4500,
      data: { op: 'pairList', id: props.id, room: props.network.room },
    })
    offline.value = !r.success
    if (r.success) requests.value = r.data.requests
  } finally {
    pending = false
  }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(props.network.link)
    copied.value = true
    setTimeout(() => (copied.value = false), 3000)
  } catch {
    manual.value = true
  }
}
onMounted(() => {
  timer = window.setInterval(poll, 1200)
  poll()
})
onUnmounted(() => clearInterval(timer))
function approve(pin: string) {
  if (!props.busy && /^\d{6}$/.test(pin))
    emit('approve', {
      room: manual.value ? '' : props.network.room,
      pin,
      role: selected.value,
      fullAccess: selected.value === 'guardian',
    })
}
</script>
<template>
  <div class="phoneShare">
    <h2><Smartphone /> 手机共享</h2>
    <p>{{ title }}{{ demo ? ' · 示例宝宝' : '' }} · 手机和电脑连同一个 Wi-Fi</p>
    <div v-if="!seconds" class="note">
      二维码已过期。<button class="link" @click="emit('refresh')">换一个码</button>
    </div>
    <template v-else>
      <div class="roles">
        <button v-for="r in roles" :key="r.id" :aria-pressed="selected === r.id" @click="selected = r.id">
          <component :is="r.icon" />{{ r.label }}
        </button>
      </div>
      <p :class="{ privileged: selected === 'guardian' }">
        {{ roles.find((r) => r.id === selected)?.summary }}
      </p>
      <div v-if="offline" class="alert">暂时连不上小芽，正在重试…</div>
      <template v-else-if="manual || requests.length">
        <section class="verifyPin">
          <ShieldCheck />
          <h3>{{ manual ? '输入手机显示的六位数字' : '请核对手机上的数字' }}</h3>
          <p>只允许正在你身边配对的设备。</p>
          <template v-if="manual">
            <input
              aria-label="手机配对码"
              inputmode="numeric"
              autocomplete="off"
              type="text"
              maxlength="6"
              v-model="code"
              placeholder="六位数字"
            />
            <button class="primary" :disabled="busy || !/^\d{6}$/.test(code)" @click="approve(code)">
              确认连接 · {{ roles.find((r) => r.id === selected)?.label }}
            </button>
          </template>
          <template v-else>
            <div v-for="r in requests" :key="r.pin">
              <b class="pin">{{ r.pin }}</b>
              <button class="primary" :disabled="busy" @click="approve(r.pin)">
                数字一致，允许{{ roles.find((r) => r.id === selected)?.label }}
              </button>
            </div>
          </template>
        </section>
        <button class="more" @click="emit('refresh')"><ArrowLeft />返回扫码</button>
      </template>
      <template v-else>
        <div class="pairQr">
          <img :src="network.qr" alt="扫码连接小芽" />
          <b>用手机相机扫码</b>
          <small>扫码后在这里核对数字 · {{ ttl }}</small>
        </div>
        <div class="row phoneLinks">
          <button class="link" @click="copy"><Copy />{{ copied ? '已复制' : '复制链接' }}</button>
          <button class="link" @click="manual = true">输入手机配对码 <ChevronRight /></button>
        </div>
      </template>
      <details class="tls" :open="manual">
        <summary>首次连接 · 核对证书指纹</summary>
        <p>
          在 Safari 或 Chrome 打开
          <b>{{ network.origin }}</b>。电脑需保持唤醒。直接打开地址时，可在这里输入手机显示的六位数字。
        </p>
        <p>
          小芽使用本机签发的证书。若浏览器提示不受信任，请在证书详情核对下方 SHA-256
          指纹，无法核实请停止连接。
        </p>
        <code>{{ network.fingerprint }}</code>
      </details>
    </template>
    <button class="more deviceLink" @click="emit('manage')">
      <Laptop />管理已连接的设备<ChevronRight />
    </button>
  </div>
</template>
