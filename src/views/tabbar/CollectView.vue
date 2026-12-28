<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import { getArticlesCollectAPI, type Article } from '@/apis/article'
import { ref } from 'vue'

const list = ref<Article[]>([])
const isLoading = ref(false)
const isFinished = ref(false)
const error = ref(false)
const page = ref(1)

// 由 van-list 的 @load 触发（首次挂载、滚动到底、点击重试都会触发）。
// 不要再在 setup 里手动调用一次，否则会和 @load 并发请求同一页，导致条目重复、页码错乱
const getCollectList = async () => {
  try {
    error.value = false
    // 获取收藏列表API请求
    const res = await getArticlesCollectAPI({ page: page.value })
    if (page.value === 1) {
      // 第一页，替换数据
      list.value = res.data.rows
    } else {
      // 后续页，追加数据
      list.value.push(...res.data.rows)
    }
    // 更新页码
    page.value++
    // 更新是否加载完成
    if (page.value > res.data.pageTotal) {
      isFinished.value = true
    }
  } catch (err) {
    // 请求失败：切到 van-list 错误态，展示“加载失败，点击重试”，避免自动重试死循环
    console.error('获取收藏列表失败:', err)
    error.value = true
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="collect-view">
    <van-nav-bar fixed title="我的收藏">
      <template #right>
        <BrandLogo />
      </template>
    </van-nav-bar>
    <van-list
      v-model:loading="isLoading"
      v-model:error="error"
      :finished="isFinished"
      finished-text="没有更多了"
      error-text="加载失败，点击重试"
      @load="getCollectList"
    >
      <ArticleItem v-for="item in list" :key="item.id" :item="item" />
    </van-list>
  </div>
</template>

<style lang="scss" scoped>
.collect-view {
  margin-bottom: 50px;
  margin-top: 44px;
}
</style>
