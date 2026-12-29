// 文章评论工具：接口未提供评论服务，这里用 localStorage 按文章维度持久化（支持评论回复）

export interface CommentItem {
  id: string
  articleId: string
  userId: string
  username: string
  avatar: string
  content: string
  createdAt: string
  /** 所属的顶级评论 id；顶级评论自身不带该字段 */
  parentId?: string
  /** 被回复人的昵称（显示「回复 @xxx」） */
  replyToName?: string
  /** 是否为演示用的随机种子评论 */
  seed?: boolean
}

export interface AddCommentPayload {
  userId: string
  username: string
  avatar: string
  content: string
  parentId?: string
  replyToName?: string
  id?: string
  createdAt?: string
  seed?: boolean
}

const COMMENT_KEY = 'interview_comments'

type CommentStore = Record<string, CommentItem[]>

const readAll = (): CommentStore => {
  try {
    const str = localStorage.getItem(COMMENT_KEY)
    const data = str ? JSON.parse(str) : {}
    return data && typeof data === 'object' ? data : {}
  } catch (error) {
    console.error('读取评论失败:', error)
    return {}
  }
}

const writeAll = (data: CommentStore): void => {
  try {
    localStorage.setItem(COMMENT_KEY, JSON.stringify(data))
  } catch (error) {
    console.error('保存评论失败:', error)
  }
}

// 格式化时间：YYYY-MM-DD HH:mm
export const formatCommentTime = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

// 获取某篇文章的评论（最新添加的在前面；顶层评论与回复平铺存放，页面按 parentId 分组展示）
export const getComments = (articleId: string): CommentItem[] => {
  const all = readAll()
  return Array.isArray(all[articleId]) ? all[articleId] : []
}

// 添加评论或回复
export const addComment = (articleId: string, payload: AddCommentPayload): CommentItem => {
  const all = readAll()
  const list = Array.isArray(all[articleId]) ? all[articleId] : []
  const item: CommentItem = {
    id: payload.id || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    articleId,
    userId: payload.userId,
    username: payload.username,
    avatar: payload.avatar,
    content: payload.content,
    createdAt: payload.createdAt || formatCommentTime(new Date()),
    ...(payload.parentId ? { parentId: payload.parentId, replyToName: payload.replyToName || '' } : {}),
    ...(payload.seed ? { seed: true } : {})
  }
  // 种子数据按 id 去重，避免同一篇文章重复插入
  const next = list.some((c) => c.id === item.id) ? list : [item, ...list]
  all[articleId] = next
  writeAll(all)
  return item
}

// 删除评论（仅删除自己的）：删除顶级评论时，其下的回复一并删除
export const removeComment = (articleId: string, commentId: string, userId: string): boolean => {
  const all = readAll()
  const list = Array.isArray(all[articleId]) ? all[articleId] : []
  const target = list.find((item) => item.id === commentId && item.userId === userId)
  if (!target) return false
  const next = list.filter((item) => {
    if (item.id === commentId) return false
    if (!target.parentId && item.parentId === commentId) return false
    return true
  })
  all[articleId] = next
  writeAll(all)
  return true
}
