import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'

// 换地方/换网络时只改这一行：开发服务器使用的局域网 IP，启动后只显示这个访问地址
const DEV_HOST = '192.168.163.122'

export default defineConfig({
  base: './',
  server: {
    host: DEV_HOST,
    port: 5173,
  },
  plugins: [
    vue(),
    AutoImport({
      resolvers: [VantResolver()]
    }),
    Components({
      resolvers: [VantResolver()]
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  optimizeDeps: {
    // Vant 按需引入的样式是在编译期注入的，扫描阶段看不到，提前声明避免运行时二次预构建导致页面反复重载
    include: [
      'vue',
      'vue-router',
      'pinia',
      'axios',
      'vant',
      'vant/es',
      'vant/es/toast/style/index',
      'vant/es/dialog/style/index',
      'vant/es/tabbar/style/index',
      'vant/es/tabbar-item/style/index',
      'vant/es/form/style/index',
      'vant/es/field/style/index',
      'vant/es/button/style/index',
      'vant/es/nav-bar/style/index',
      'vant/es/list/style/index',
      'vant/es/cell/style/index',
      'vant/es/cell-group/style/index',
      'vant/es/icon/style/index',
      'vant/es/skeleton/style/index',
      'vant/es/skeleton-title/style/index',
      'vant/es/skeleton-paragraph/style/index',
      'vant/es/image/style/index',
      'vant/es/grid/style/index',
      'vant/es/grid-item/style/index',
      'vant/es/empty/style/index',
      'vant/es/search/style/index',
      'vant/es/checkbox/style/index',
      'vant/es/share-sheet/style/index',
      'vant/es/popup/style/index',
      'vant/es/uploader/style/index'
    ]
  }
})
