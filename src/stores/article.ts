import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getArticlesAPI, type ArticleRowItem, type ArticlesParams } from '@/apis/article'

export const useArticleStore = defineStore('article', () => {
  // 状态
  const articleList = ref<ArticleRowItem[]>([])
  const currentPage = ref(1)
  const sorter = ref<string | undefined>('weight_desc')
  const isLoading = ref(false)
  const isFinished = ref(false)
  const pageSize = ref(10)

  // 全量面经缓存：仅在使用“分类 / 搜索”时按需加载（接口单页最多 100 条，共 6 页）
  const allArticles = ref<ArticleRowItem[]>([])
  const allLoaded = ref(false)
  const allLoading = ref(false)
  let allPromise: Promise<void> | null = null

  const loadAllArticles = (): Promise<void> => {
    if (allLoaded.value) return Promise.resolve()
    if (allPromise) return allPromise
    allLoading.value = true
    allPromise = (async () => {
      const first = await getArticlesAPI({ current: 1, sorter: 'weight_desc', pageSize: 100 })
      const rows = [...first.data.rows]
      const pageTotal = first.data.pageTotal
      if (pageTotal > 1) {
        const rest = await Promise.all(
          Array.from({ length: pageTotal - 1 }, (_, i) =>
            getArticlesAPI({ current: i + 2, sorter: 'weight_desc', pageSize: 100 })
          )
        )
        rest.forEach((res) => rows.push(...res.data.rows))
      }
      allArticles.value = rows
      allLoaded.value = true
    })().finally(() => {
      allPromise = null
      allLoading.value = false
    })
    return allPromise
  }

  // 获取文章列表
  const getArticles = async (params?: Partial<ArticlesParams>) => {
    isLoading.value = true
    const requestParams = {
      current: currentPage.value,
      sorter: sorter.value,
      pageSize: pageSize.value,
      ...params
    }

    // 注意：这里不在 finally 里立即把 isLoading 置回 false。
    // 请求失败时如果 loading 先变回 false、error 还没置 true，van-list 会误以为“还没加载完”，
    // 在同一轮事件循环里再触发一次 @load，导致失败时重复请求同一页。
    // 失败时由调用方在同一次同步代码里依次 error=true、isLoading=false。
    const res = await getArticlesAPI(requestParams)

    if (currentPage.value === 1) {
      // 第一页，替换数据
      articleList.value = res.data.rows
    } else {
      // 后续页，追加数据
      articleList.value.push(...res.data.rows)
    }

    // 更新分页信息
    currentPage.value++
    isFinished.value = currentPage.value > res.data.pageTotal
    isLoading.value = false

    return res
  }

  // 刷新文章列表
  const refreshArticles = async () => {
    currentPage.value = 1
    isFinished.value = false
    articleList.value = []
    await getArticles()
  }

  // 切换排序
  const changeSorter = async (newSorter: string | undefined) => {
    sorter.value = newSorter
    await refreshArticles()
  }

  // 清空列表与分页缓存，但不改动 isLoading。
  // 用于 401 等“请求进行中”的清理场景：若此时把 isLoading 置回 false，van-list 会误判为加载结束，
  // 立刻再触发一次 @load，造成重复请求。
  const clearArticles = () => {
    articleList.value = []
    currentPage.value = 1
    sorter.value = 'weight_desc'
    isFinished.value = false
  }

  // 重置状态
  const resetState = () => {
    clearArticles()
    isLoading.value = false
    allArticles.value = []
    allLoaded.value = false
  }

  return {
    articleList,
    currentPage,
    sorter,
    isLoading,
    isFinished,
    pageSize,
    allArticles,
    allLoaded,
    allLoading,
    getArticles,
    loadAllArticles,
    refreshArticles,
    changeSorter,
    clearArticles,
    resetState
  }
})
