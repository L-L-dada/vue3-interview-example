<script setup lang="ts">
import logoNoodle from '@/assets/logo-noodle.png'
import { useRouter } from 'vue-router'

// 全站统一品牌头：可选返回键 + 图标 + 面经，点击品牌回到首页
const props = withDefaults(
  defineProps<{
    // 是否在品牌图标左侧显示“返回上一页”按钮（子页面开启，首页/一级 Tab 页不显示）
    back?: boolean
  }>(),
  { back: false }
)

const router = useRouter()

const goHome = async () => {
  if (router.currentRoute.value.path === '/article') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  await router.push('/article')
  window.scrollTo({ top: 0 })
}

// 返回上一页；若没有可返回的历史（例如直接打开该页面链接），则回到首页
const goBack = () => {
  if (!props.back) return
  const state = window.history.state as { back?: string | null } | null
  if (state?.back) {
    router.back()
    return
  }
  if (router.currentRoute.value.path === '/article') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  router.replace('/article')
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="brand-wrap">
    <button
      v-if="back"
      type="button"
      class="brand-back"
      aria-label="返回上一页"
      @click="goBack"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M14.5 5.5 8 12l6.5 6.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <button type="button" class="brand-logo" aria-label="返回首页" @click="goHome">
      <img class="brand-icon" :src="logoNoodle" alt="" draggable="false" />
      <span class="brand-title">面经</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.brand-wrap {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 44px;
}

.brand-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 30px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #9c6b3f;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  svg {
    width: 22px;
    height: 22px;
    display: block;
  }

  &:active {
    opacity: 0.6;
  }
}

.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  &:active {
    opacity: 0.72;
  }

  .brand-icon {
    display: block;
    flex: none;
    width: 34px;
    height: 34px;
    object-fit: contain;
  }

  .brand-title {
    font-size: 22px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: 1px;
    color: #9c6b3f;
    text-shadow: 0 2px 6px rgba(156, 107, 63, 0.16);
  }
}
</style>
