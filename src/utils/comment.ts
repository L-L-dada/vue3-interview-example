// 文章评论工具：接口未提供评论服务，这里用 localStorage 按文章维度持久化

export interface CommentItem {
  id: string
  articleId: string
  userId: string
  username: string
  avatar: string
  content: string
  createdAt: string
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

// 获取某篇文章的评论（最新的在前面）
export const getComments = (articleId: string): CommentItem[] => {
  const all = readAll()
  return Array.isArray(all[articleId]) ? all[articleId] : []
}

// 添加评论
export const addComment = (
  articleId: string,
  payload: { userId: string; username: string; avatar: string; content: string }
): CommentItem => {
  const all = readAll()
  const list = Array.isArray(all[articleId]) ? all[articleId] : []
  const item: CommentItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    articleId,
    userId: payload.userId,
    username: payload.username,
    avatar: payload.avatar,
    content: payload.content,
    createdAt: formatCommentTime(new Date())
  }
  all[articleId] = [item, ...list]
  writeAll(all)
  return item
}

// 删除评论（仅删除自己的）
export const removeComment = (articleId: string, commentId: string, userId: string): boolean => {
  const all = readAll()
  const list = Array.isArray(all[articleId]) ? all[articleId] : []
  const next = list.filter((item) => !(item.id === commentId && item.userId === userId))
  if (next.length === list.length) return false
  all[articleId] = next
  writeAll(all)
  return true
}
