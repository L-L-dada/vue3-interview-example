<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import { useArticleStore } from '@/stores/article'
import { storeToRefs } from 'pinia'
import { ref } from 'vue'

const articleStore = useArticleStore()
const { articleList, isLoading, isFinished, sorter } = storeToRefs(articleStore)
// 加载失败状态：交给 van-list 展示“加载失败，点击重试”，同时阻止失败后自动重复请求
const error = ref(false)

// 获取文章列表
const getArticles = async () => {
  try {
    error.value = false
    await articleStore.getArticles()
  } catch (err) {
    // 错误提示由 request 响应拦截器统一弹出，这里只负责切到错误态
    console.error('获取面经列表失败:', err)
    // 同步先置 error 再结束 loading，避免 van-list 看到 loading=false && error=false 时自动重试
    error.value = true
    isLoading.value = false
  }
}

// 切换排序字段
const changeSorter = async (value: string | null) => {
  try {
    error.value = false
    await articleStore.changeSorter(value)
  } catch (err) {
    console.error('切换排序失败:', err)
    error.value = true
    isLoading.value = false
  }
}
</script>

<template>
  <div class="home-view">
    <!-- 顶部导航栏 -->
    <nav class="my-nav van-hairline--bottom">
      <a
        href="javascript:;"
        @click="changeSorter('weight_desc')"
        :class="{ active: sorter === 'weight_desc' }"
      >
        推荐
      </a>
      <a href="javascript:;" @click="changeSorter(null)" :class="{ active: sorter === null }">
        最新
      </a>
      <div class="logo">
        <div class="logo-text">面经</div>
      </div>
    </nav>

    <!-- 文章列表 -->
    <van-list
      class="article-list"
      v-model:loading="isLoading"
      v-model:error="error"
      :finished="isFinished"
      @load="getArticles"
      finished-text="没有更多了"
      error-text="加载失败，点击重试"
    >
      <!-- 文章项 -->
      <ArticleItem v-for="item in articleList" :key="item.id" :item="item" />
    </van-list>
  </div>
</template>

<style lang="scss" scoped>
.home-view {
  margin-bottom: 50px;
  margin-top: 44px;
}

.my-nav {
  height: 44px;
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  z-index: 999;
  background: #FFFDF8;
  display: flex;
  align-items: center;

  > a {
    color: #9C8877;
    font-size: 14px;
    line-height: 44px;
    margin-left: 20px;
    position: relative;
    transition: all 0.3s;
    text-decoration: none;

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      bottom: 0;
      width: 0;
      height: 2px;
      background: #9C6B3F;
      transition: all 0.3s;
    }

    &.active {
      color: #9C6B3F;
      font-weight: 600;

      &::after {
        width: 14px;
      }
    }
  }

  .logo {
    flex: 1;
    display: flex;
    justify-content: flex-end;

    .logo-text {
      font-size: 18px;
      font-weight: bold;
      color: var(--van-primary-color);
      margin-right: 16px;
      line-height: 44px;
    }
  }
}
</style>
