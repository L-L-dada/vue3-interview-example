<script setup lang="ts">
import logoNoodle from '@/assets/logo-noodle.png'
import { useRouter } from 'vue-router'

// 全站统一品牌头：图标 + 面经，点击回到首页
const router = useRouter()

const goHome = async () => {
  if (router.currentRoute.value.path === '/article') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  await router.push('/article')
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <button type="button" class="brand-logo" aria-label="返回首页" @click="goHome">
    <img class="brand-icon" :src="logoNoodle" alt="" draggable="false" />
    <span class="brand-title">面经</span>
  </button>
</template>

<style lang="scss" scoped>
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
