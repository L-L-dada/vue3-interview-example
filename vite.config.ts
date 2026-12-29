import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.NODE_ENV === 'development' ? './' : '/vue3-interview-example/', // 配置为相对路径，便于部署到任意路径
  plugins: [
    vue(),
    AutoImport({
      resolvers: [VantResolver()],
    }),
    Components({
      resolvers: [VantResolver()],
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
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
      'vant/es/image/style/index',
      'vant/es/grid/style/index',
      'vant/es/grid-item/style/index',
    ],
  },
})
