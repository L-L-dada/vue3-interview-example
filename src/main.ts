import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/index'

// 手动导入 Vant 函数式API样式
import 'vant/es/toast/style'
import 'vant/es/dialog/style'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

app.mount('#app')
