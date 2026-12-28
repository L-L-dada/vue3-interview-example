<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import { useArticleStore } from '@/stores/article'
import type { Article } from '@/apis/article'
import { ARTICLE_CATEGORIES, classifyArticle, getArticlePlainText } from '@/utils/articleCategory'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const PAGE_SIZE = 10
const ALL_CATEGORY = '全部'
const categoryTabs = [ALL_CATEGORY, ...ARTICLE_CATEGORIES]

const articleStore = useArticleStore()
const { articleList, sorter } = storeToRefs(articleStore)

// 列表加载状态（浏览模式走接口分页，分类/搜索模式走本地全量数据）
const loading = ref(false)
const error = ref(false)
const localFinished = ref(false)
const visibleCount = ref(PAGE_SIZE)

// 分类与搜索
const category = ref<string>(ALL_CATEGORY)
const keyword = ref('')
const searchText = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined

// 是否处于“分类 / 搜索”发现模式
const isDiscover = computed(() => category.value !== ALL_CATEGORY || keyword.value.trim() !== '')

// 按分类 + 关键词过滤并排序（分类/搜索模式）
const filteredList = computed<Article[]>(() => {
  if (!isDiscover.value) return []
  const terms = keyword.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const list = articleStore.allArticles.filter((item) => {
    if (category.value !== ALL_CATEGORY && classifyArticle(item) !== category.value) {
      return false
    }
    if (!terms.length) return true
    const haystack = `${getArticlePlainText(item)} ${item.creator || ''}`.toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
  const sorted = [...list]
  if (sorter.value === 'weight_desc') {
    sorted.sort((a, b) => (Number(b.likeCount) || 0) - (Number(a.likeCount) || 0))
  } else {
    sorted.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  }
  return sorted
})

// 当前展示的列表：浏览模式用接口分页列表，发现模式按 visibleCount 分批显示
const displayList = computed<Article[]>(() =>
  isDiscover.value ? filteredList.value.slice(0, visibleCount.value) : articleList.value
)

const finished = computed(() => (isDiscover.value ? localFinished.value : articleStore.isFinished))

const finishedText = computed(() => {
  if (isDiscover.value && articleStore.allLoaded && filteredList.value.length === 0) return ''
  return '没有更多了'
})

const showEmpty = computed(
  () =>
    isDiscover.value &&
    articleStore.allLoaded &&
    !loading.value &&
    !error.value &&
    filteredList.value.length === 0
)

// 发现模式：进入分类/搜索时加载全量数据并展示首批
const enterDiscover = async () => {
  visibleCount.value = PAGE_SIZE
  localFinished.value = false
  error.value = false
  loading.value = true
  try {
    await articleStore.loadAllArticles()
    await nextTick()
    localFinished.value = visibleCount.value >= filteredList.value.length
  } catch (err) {
    console.error('加载面经数据失败:', err)
    error.value = true
  } finally {
    await nextTick()
    loading.value = false
  }
}

// 浏览模式：重新拉取第一页（按当前 sorter）
const loadFirstPage = async () => {
  error.value = false
  loading.value = true
  try {
    await articleStore.refreshArticles()
  } catch (err) {
    console.error('获取面经列表失败:', err)
    articleStore.isLoading = false
    error.value = true
  } finally {
    await nextTick()
    loading.value = false
  }
}

// van-list @load：首次进入、滚动触底、点击错误重试都会触发
const onLoad = async () => {
  if (isDiscover.value) {
    try {
      error.value = false
      if (!articleStore.allLoaded) {
        await articleStore.loadAllArticles()
      } else {
        visibleCount.value += PAGE_SIZE
      }
      await nextTick()
      localFinished.value = visibleCount.value >= filteredList.value.length
      await nextTick()
      loading.value = false
    } catch (err) {
      console.error('获取面经列表失败:', err)
      error.value = true
      await nextTick()
      loading.value = false
    }
    return
  }

  try {
    error.value = false
    await articleStore.getArticles()
    await nextTick()
    loading.value = false
  } catch (err) {
    // 错误提示由 request 响应拦截器统一弹出，这里只负责切到错误态
    console.error('获取面经列表失败:', err)
    // 先置 error 再结束 loading，避免 van-list 看到 loading=false && error=false 时自动重试
    error.value = true
    await nextTick()
    loading.value = false
  }
}

// 切换排序字段（推荐 / 最新）
const changeSorter = async (value: string | null) => {
  if (sorter.value === value) return
  if (isDiscover.value) {
    articleStore.sorter = value
    visibleCount.value = PAGE_SIZE
    localFinished.value = false
    await nextTick()
    localFinished.value = visibleCount.value >= filteredList.value.length
    window.scrollTo({ top: 0 })
    return
  }
  loading.value = true
  error.value = false
  try {
    await articleStore.changeSorter(value)
  } catch (err) {
    console.error('切换排序失败:', err)
    articleStore.isLoading = false
    error.value = true
  } finally {
    await nextTick()
    loading.value = false
  }
}

// 搜索框输入：300ms 防抖后应用关键词
watch(searchText, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    keyword.value = value.trim()
  }, 300)
})

const applySearchNow = (value: string) => {
  clearTimeout(searchTimer)
  searchText.value = value
  keyword.value = value.trim()
}

const onSearch = (value: string) => {
  applySearchNow(value || '')
}

const onClear = () => {
  applySearchNow('')
}

// 分类 / 关键词变化时切换数据源并重置分页
watch([category, keyword], async ([nextCategory, nextKeyword], [prevCategory, prevKeyword]) => {
  const wasDiscover = prevCategory !== ALL_CATEGORY || Boolean(prevKeyword)
  const nowDiscover = nextCategory !== ALL_CATEGORY || Boolean(nextKeyword)
  if (wasDiscover === nowDiscover && !nowDiscover) return
  window.scrollTo({ top: 0 })

  if (nowDiscover && !wasDiscover) {
    await enterDiscover()
    return
  }
  if (!nowDiscover && wasDiscover) {
    await loadFirstPage()
    return
  }
  // 发现模式内切换分类 / 关键词
  visibleCount.value = PAGE_SIZE
  localFinished.value = false
  if (!articleStore.allLoaded) {
    await enterDiscover()
  } else {
    error.value = false
    await nextTick()
    localFinished.value = visibleCount.value >= filteredList.value.length
    await nextTick()
  }
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
})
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

    <!-- 搜索 + 分类 -->
    <div class="discover-bar">
      <van-search
        v-model="searchText"
        class="search-box"
        shape="round"
        placeholder="搜索标题 / 内容 / 作者"
        @search="onSearch"
        @clear="onClear"
      />
      <div class="cat-scroll">
        <button
          v-for="name in categoryTabs"
          :key="name"
          type="button"
          class="cat-chip"
          :class="{ active: category === name }"
          @click="category = name"
        >
          {{ name }}
        </button>
      </div>
    </div>

    <!-- 分类 / 搜索结果统计 -->
    <div v-if="isDiscover" class="discover-tip">
      <span class="tip-text">{{
        keyword
          ? category !== ALL_CATEGORY
            ? `${category} · 搜索“${keyword}”`
            : `搜索“${keyword}”`
          : category
      }}</span>
      <span class="tip-count">共 {{ filteredList.length }} 篇</span>
    </div>

    <!-- 文章列表 -->
    <van-list
      class="article-list"
      v-model:loading="loading"
      v-model:error="error"
      :finished="finished"
      :finished-text="finishedText"
      @load="onLoad"
      error-text="加载失败，点击重试"
    >
      <ArticleItem v-for="item in displayList" :key="item.id" :item="item" />
    </van-list>

    <!-- 搜索 / 分类无结果 -->
    <van-empty
      v-if="showEmpty"
      image="search"
      :image-size="80"
      description="没有找到相关面经，换个关键词或分类试试"
    />
  </div>
</template>

<style lang="scss" scoped>
.home-view {
  margin-bottom: 50px;
  // 固定导航(44px) + 搜索与分类栏(约 87px)，多留一点避免首条内容被压住
  padding-top: 136px;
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

.discover-bar {
  position: fixed;
  top: 44px;
  left: 0;
  width: 100%;
  z-index: 998;
  background: #FFFDF8;
  border-bottom: 1px solid rgba(156, 107, 63, 0.08);

  .search-box {
    padding: 8px 12px 2px;
    background: transparent;

    :deep(.van-search__content) {
      background: #f3e7d2;
      padding-left: 10px;
    }

    :deep(.van-field__left-icon) {
      color: #9c6b3f;
    }

    :deep(.van-field__control) {
      font-size: 13px;
      color: #3e2c1c;

      &::placeholder {
        color: #b6a08c;
      }
    }
  }

  .cat-scroll {
    display: flex;
    gap: 8px;
    padding: 6px 12px 8px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .cat-chip {
    flex: none;
    height: 28px;
    line-height: 26px;
    padding: 0 12px;
    border-radius: 14px;
    border: 1px solid rgba(156, 107, 63, 0.25);
    background: #fffdf8;
    color: #8a6a4d;
    font-size: 12px;
    transition: all 0.2s;

    &.active {
      background: linear-gradient(135deg, #b98a5a 0%, #9c6b3f 100%);
      border-color: transparent;
      color: #fff;
      font-weight: 600;
      box-shadow: 0 3px 8px rgba(156, 107, 63, 0.25);
    }
  }
}

.discover-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 2px;
  font-size: 12px;
  color: #9C8877;

  .tip-text {
    color: #7a4e28;
    font-weight: 600;
  }
}
</style>
