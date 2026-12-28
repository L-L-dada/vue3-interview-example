import { createApp } from 'vue'
import { createPinia } from 'pinia'

// 手动导入 Vant 函数式API样式
import "vant/es/toast/style"
import "vant/es/dialog/style"

// 桌面宽屏外壳模式（index.html 注入 iframe 手机框）下：
// 外层文档只负责展示外壳，真正的应用运行在 iframe 里（?embed=1）。
// 如果外层也挂载一份隐藏的 #app，会多跑一套路由与请求、并改写外层地址栏 hash，故跳过挂载。
// 注意：router / App 必须延迟到确认不是外壳后再加载，因为 createWebHashHistory 在模块初始化时
// 就会把外层地址栏改写成 #/。
const isOuterShell =
  window.self === window.top && document.documentElement.classList.contains('shell-mode')

const mountApp = async () => {
  const [{ default: App }, { default: router }] = await Promise.all([
    import('./App.vue'),
    import('./router/index')
  ])
  const app = createApp(App)
  app.use(createPinia())
  app.use(router)
  app.mount('#app')
}

if (!isOuterShell) {
  mountApp()
}
