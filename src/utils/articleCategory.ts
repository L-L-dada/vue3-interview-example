import type { ArticleRowItem } from '@/apis/article'

// 面经内容分类（按标题 + 正文里的技术关键词自动归类，按顺序优先匹配）
export const ARTICLE_CATEGORIES = ['前端框架', '基础/网络', '算法/笔试', '后端/数据库', '其他'] as const

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number]

// 算法 / 笔试相关
const ALGO_RE = /算法题|手撕|手写代码|编程题|笔试题|leetcode|算法岗|算法工程师|排序算法|动态规划/i
// 后端 / 数据库相关
const BACKEND_RE = /java(?!script)|spring|mybatis|mysql|redis|后端|服务端|dubbo|jvm|微服务|数据库/i
// 前端框架 / 组件化
const FRAMEWORK_RE = /vue|react|angular|组件|pinia|vuex|redux|小程序/i
// 前端基础 / 网络 / 工程化
const BASIC_RE = /webpack|vite|http|跨域|浏览器|缓存|node|es6|typescript|css|html|\bjs\b/i

// 把 HTML 正文转成纯文本（用于关键词分类与搜索）
const stripHtml = (html: string): string =>
  (html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

const plainTextCache = new Map<string, string>()
const categoryCache = new Map<string, ArticleCategory>()

// 单篇文章的纯文本缓存（搜索 + 分类复用，避免每次输入都重新解析 HTML）
export const getArticlePlainText = (article: ArticleRowItem): string => {
  const key = String(article.id)
  const cached = plainTextCache.get(key)
  if (cached !== undefined) return cached
  const text = `${article.stem || ''} ${stripHtml(article.content)}`.trim()
  plainTextCache.set(key, text)
  return text
}

// 按内容给文章归类
export const classifyArticle = (article: ArticleRowItem): ArticleCategory => {
  const key = String(article.id)
  const cached = categoryCache.get(key)
  if (cached) return cached

  const text = getArticlePlainText(article)
  let result: ArticleCategory = '其他'
  if (ALGO_RE.test(text)) result = '算法/笔试'
  else if (BACKEND_RE.test(text)) result = '后端/数据库'
  else if (FRAMEWORK_RE.test(text)) result = '前端框架'
  else if (BASIC_RE.test(text)) result = '基础/网络'

  categoryCache.set(key, result)
  return result
}
