import { createApp } from 'vue'
import Demo from './Demo.vue'
import { translate } from './translate'
import '../../app/pages/style.css'
import '../../app/pages/journey.css'
import '../../app/pages/playful.css'
const app = createApp(Demo)
app.config.globalProperties.$tr = translate
app.mount('#app')
