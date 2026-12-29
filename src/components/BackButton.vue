<script setup lang="ts">
import { useRouter } from 'vue-router'

// 导航栏最左侧“返回上一页”按钮，放在 van-nav-bar 的 #left 插槽里
const router = useRouter()

const goBack = () => {
  // 有上一页历史就正常返回；直接打开子页链接没有历史时，兜底回首页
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
  <button type="button" class="nav-back" aria-label="返回上一页" @click="goBack">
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
</template>

<style lang="scss" scoped>
.nav-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 44px;
  margin-left: -8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #9c6b3f;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  svg {
    display: block;
    width: 24px;
    height: 24px;
  }

  &:active {
    opacity: 0.6;
  }
}
</style>
