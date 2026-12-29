// 「收到的评论」通知：评论接口只在本地，这里按用户维度存在 localStorage

export interface NoticeItem {
  id: string
  /** 评论人信息 */
  fromUserId: string
  fromName: string
  /** 被回复的文章与评论 */
  articleId: string
  articleTitle: string
  /** 对方回复的那条评论 id（用于点击后定位到具体评论） */
  commentId: string
  /** 我原来的评论内容（被回复的文字） */
  quote: string
  /** 对方回复的内容 */
  replyContent: string
  createdAt: string
  read: boolean
}

const NOTICE_PREFIX = 'interview_notices:'

const keyOf = (userId: string): string => `${NOTICE_PREFIX}${userId}`

export const getNotices = (userId: string): NoticeItem[] => {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(keyOf(userId))
    const data = raw ? JSON.parse(raw) : []
    if (!Array.isArray(data)) return []
    return [...data].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  } catch (error) {
    console.error('读取通知失败:', error)
    return []
  }
}

const writeNotices = (userId: string, list: NoticeItem[]): void => {
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(list))
  } catch (error) {
    console.error('保存通知失败:', error)
  }
}

// 新增一条通知（同 id 不重复写入）
export const addNotice = (userId: string, notice: NoticeItem): boolean => {
  if (!userId || !notice.id) return false
  const list = getNotices(userId)
  if (list.some((item) => item.id === notice.id)) return false
  writeNotices(userId, [notice, ...list])
  return true
}

export const markNoticeRead = (userId: string, noticeId: string): void => {
  const list = getNotices(userId)
  let changed = false
  const next = list.map((item) => {
    if (item.id === noticeId && !item.read) {
      changed = true
      return { ...item, read: true }
    }
    return item
  })
  if (changed) writeNotices(userId, next)
}

export const markAllNoticesRead = (userId: string): void => {
  const list = getNotices(userId)
  if (!list.some((item) => !item.read)) return
  writeNotices(userId, list.map((item) => ({ ...item, read: true })))
}

export const unreadNoticeCount = (userId: string): number =>
  getNotices(userId).filter((item) => !item.read).length
