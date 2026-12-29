<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'
import type { ArticleRowItem } from '@/apis/article'
import { ARTICLE_CATEGORIES, classifyArticle, getArticlePlainText } from '@/utils/articleCategory'
import { hasSeededCommunity, seedCommunity } from '@/utils/communitySeed'
import { getStoredLastUsername } from '@/utils/storage'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const PAGE_SIZE = 10
const ALL_CATEGORY = '全部'
const categoryTabs = [ALL_CATEGORY, ...ARTICLE_CATEGORIES]

const articleStore = useArticleStore()
const userStore = useUserStore()
const { articleList, sorter } = storeToRefs(articleStore)

// 首次进入首页后，为当前用户随机生成几条“他人回复我的评论”的演示数据（每个用户只生成一次）
let seedingCommunity = false
const seedCommunityIfNeeded = async () => {
  if (seedingCommunity) return
  const userId = userStore.userId
  if (!userId || hasSeededCommunity(userId)) return
  seedingCommunity = true
  try {
    if (!userStore.userProfile) {
      await userStore.getUserProfile().catch(() => {})
    }
    const username =
      userStore.userProfile?.name ||
      userStore.userProfile?.username ||
      getStoredLastUsername() ||
      '我'
    seedCommunity({ userId, username, articles: articleStore.articleList })
  } catch (error) {
    console.error('生成演示互动数据失败:', error)
  } finally {
    seedingCommunity = false
  }
}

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

// ===== 分类栏横向滑动（滚轮 / 鼠标拖拽惯性 / 触屏原生惯性 / 选中项居中） =====
const catScrollRef = ref<HTMLElement | null>(null)
let wheelRaf = 0
let wheelTarget: number | null = null
let inertiaRaf = 0
let inertiaVelocity = 0
let dragState: {
  startX: number
  startLeft: number
  moved: boolean
  lastX: number
  lastTime: number
} | null = null
let suppressClick = false
let suppressTimer: ReturnType<typeof setTimeout> | undefined

const maxScrollLeft = (el: HTMLElement) => Math.max(0, el.scrollWidth - el.clientWidth)

const stopWheelMotion = () => {
  if (wheelRaf) cancelAnimationFrame(wheelRaf)
  wheelRaf = 0
  wheelTarget = null
}

const stopInertia = () => {
  if (inertiaRaf) cancelAnimationFrame(inertiaRaf)
  inertiaRaf = 0
  inertiaVelocity = 0
}

// 把选中的分类平滑滚到中间，避免选中的标签贴在边缘看不见
const centerActiveChip = () => {
  const el = catScrollRef.value
  const chip = el?.querySelector<HTMLElement>('.cat-chip.active')
  if (!el || !chip) return
  stopWheelMotion()
  stopInertia()
  const target = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2
  el.scrollTo({
    left: Math.max(0, Math.min(target, maxScrollLeft(el))),
    behavior: 'smooth',
  })
}

// 鼠标滚轮 / 触控板：纵向滚动也转成横向滑动，带缓动
const onCatWheel = (e: WheelEvent) => {
  const el = catScrollRef.value
  if (!el) return
  const max = maxScrollLeft(el)
  if (max <= 0) return
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  if (!delta) return
  const current = wheelTarget ?? el.scrollLeft
  const next = Math.max(0, Math.min(current + delta, max))
  if (next === current) return
  e.preventDefault()
  stopInertia()
  wheelTarget = next
  if (!wheelRaf) {
    const tick = () => {
      const node = catScrollRef.value
      if (!node || wheelTarget === null) {
        wheelRaf = 0
        return
      }
      const diff = wheelTarget - node.scrollLeft
      if (Math.abs(diff) < 0.5) {
        node.scrollLeft = wheelTarget
        wheelTarget = null
        wheelRaf = 0
        return
      }
      node.scrollLeft += diff * 0.3
      wheelRaf = requestAnimationFrame(tick)
    }
    wheelRaf = requestAnimationFrame(tick)
  }
}

const onDocPointerMove = (e: PointerEvent) => {
  const el = catScrollRef.value
  if (!el || !dragState) return
  const dx = e.clientX - dragState.startX
  if (!dragState.moved) {
    if (Math.abs(dx) < 4) return
    dragState.moved = true
    el.classList.add('dragging')
  }
  e.preventDefault()
  el.scrollLeft = dragState.startLeft - dx
  const now = performance.now()
  const dt = now - dragState.lastTime
  if (dt > 0) {
    const v = (e.clientX - dragState.lastX) / dt
    inertiaVelocity = Math.max(-3, Math.min(3, v))
  }
  dragState.lastX = e.clientX
  dragState.lastTime = now
}

const finishDrag = () => {
  const el = catScrollRef.value
  window.removeEventListener('pointermove', onDocPointerMove)
  window.removeEventListener('pointerup', finishDrag)
  window.removeEventListener('pointercancel', finishDrag)
  const state = dragState
  dragState = null
  if (!el || !state) return
  el.classList.remove('dragging')
  if (!state.moved) return

  // 拖拽结束后的 click 不应切换分类
  suppressClick = true
  clearTimeout(suppressTimer)
  suppressTimer = setTimeout(() => {
    suppressClick = false
  }, 120)

  // 惯性滑动
  const v = Math.max(-3, Math.min(3, inertiaVelocity))
  stopInertia()
  if (Math.abs(v) < 0.05) return
  inertiaVelocity = v
  const glide = () => {
    const node = catScrollRef.value
    if (!node || Math.abs(inertiaVelocity) < 0.02) {
      inertiaRaf = 0
      return
    }
    node.scrollLeft -= inertiaVelocity * 16
    inertiaVelocity *= 0.94
    if (node.scrollLeft <= 0 || node.scrollLeft >= maxScrollLeft(node)) {
      inertiaRaf = 0
      inertiaVelocity = 0
      return
    }
    inertiaRaf = requestAnimationFrame(glide)
  }
  inertiaRaf = requestAnimationFrame(glide)
}

// 鼠标拖拽横滑：触屏交给浏览器原生惯性，不重复处理
const onCatPointerDown = (e: PointerEvent) => {
  if (e.pointerType === 'touch' || e.button !== 0) return
  const el = catScrollRef.value
  if (!el || maxScrollLeft(el) <= 0) return
  stopWheelMotion()
  stopInertia()
  dragState = {
    startX: e.clientX,
    startLeft: el.scrollLeft,
    moved: false,
    lastX: e.clientX,
    lastTime: performance.now(),
  }
  window.addEventListener('pointermove', onDocPointerMove)
  window.addEventListener('pointerup', finishDrag)
  window.addEventListener('pointercancel', finishDrag)
}

const onCatClickCapture = (e: MouseEvent) => {
  if (!suppressClick) return
  suppressClick = false
  clearTimeout(suppressTimer)
  e.preventDefault()
  e.stopPropagation()
}

watch(category, async () => {
  await nextTick()
  centerActiveChip()
})

// 是否处于“分类 / 搜索”发现模式
const isDiscover = computed(() => category.value !== ALL_CATEGORY || keyword.value.trim() !== '')

// 按分类 + 关键词过滤并排序（分类/搜索模式）
const filteredList = computed<ArticleRowItem[]>(() => {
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
const displayList = computed<ArticleRowItem[]>(() =>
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
    void seedCommunityIfNeeded()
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
    void seedCommunityIfNeeded()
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
const changeSorter = async (value: string | undefined) => {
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
  clearTimeout(suppressTimer)
  stopWheelMotion()
  stopInertia()
  window.removeEventListener('pointermove', onDocPointerMove)
  window.removeEventListener('pointerup', finishDrag)
  window.removeEventListener('pointercancel', finishDrag)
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
      <a href="javascript:;" @click="changeSorter(undefined)" :class="{ active: sorter === undefined }">
        最新
      </a>
      <div class="logo">
        <BrandLogo />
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
      <div
        ref="catScrollRef"
        class="cat-scroll"
        @wheel="onCatWheel"
        @pointerdown="onCatPointerDown"
        @click.capture="onCatClickCapture"
      >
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
      <ArticleItem v-for="item in displayList" :key="item.id" :article="item" />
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
    padding-right: 12px;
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
    position: relative;
    display: flex;
    gap: 8px;
    padding: 6px 12px 8px;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    user-select: none;
    -webkit-user-select: none;

    &::-webkit-scrollbar {
      display: none;
    }

    &.dragging {
      cursor: grabbing;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .cat-scroll {
      cursor: grab;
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
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 0.2s,
      color 0.2s,
      border-color 0.2s,
      box-shadow 0.2s,
      transform 0.15s;

    &:active {
      transform: scale(0.96);
    }

    &.active {
      background: linear-gradient(135deg, #b98a5a 0%, #9c6b3f 100%);
      border-color: transparent;
      color: #fff;
      font-weight: 600;
      box-shadow: 0 3px 8px rgba(156, 107, 63, 0.25);
    }
  }

  .cat-scroll.dragging .cat-chip {
    transition: none;

    &:active {
      transform: none;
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
