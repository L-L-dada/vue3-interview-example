// 社区演示种子数据：接口没有评论/回复服务，「收到的评论」用本地随机种子模拟
// 规则：每个用户首次进入首页后，从他的首页文章里随机挑 3 篇：
//   1) 给我生成一条评论 + 随机一位“他人”回复我 → 生成一条“收到的评论”通知
//   2) 再随机给这些文章加 1~2 条其他用户的评论，让评论区更热闹
// 用固定随机种子（用户 id 哈希）保证同一个用户结果稳定，刷新不会重复添加
import type { ArticleRowItem } from '@/apis/article'
import { addComment, formatCommentTime, getComments } from './comment'
import { addNotice } from './notify'

interface SeedUser {
  userId: string
  name: string
}

const MOCK_USERS: SeedUser[] = [
  { userId: 'seed_linxiaoyu', name: '林小雨' },
  { userId: 'seed_ajie', name: '阿杰' },
  { userId: 'seed_xiaolu', name: '前端小鹿' },
  { userId: 'seed_coder', name: '代码搬运工' },
  { userId: 'seed_laowang', name: '面试官老王' },
  { userId: 'seed_milktea', name: '奶茶续命中' },
  { userId: 'seed_juanwang', name: '卷王本王' },
  { userId: 'seed_coder_girl', name: '一只程序媛' }
]

// 我（当前登录用户）在种子文章里“发过”的评论
const MY_QUOTES = [
  '这个八股文总结得挺全的，收藏了',
  '请问二面大概多久出结果呀？',
  '我也是这么答的，面试官还追问了事件循环',
  '看完感觉又可以去投简历了',
  '补充一点：手写 Promise 那一题最好按 then 链式讲',
  '这道手写题我面字节的时候也遇到了'
]

// 别人回复我的评论
const REPLIES = [
  '同问，我上周面的也是这个流程',
  '哈哈哈同感，那题我当场卡住了',
  '确实，我当时也被追问了微任务队列',
  '加油，祝你早日拿到 offer！',
  '我面的时候还问了虚拟列表，可以顺手准备一下',
  '学到了，感谢分享～'
]

// 随机加给文章的其他用户评论
const EXTRA_COMMENTS = [
  '感谢分享，正好在准备下周的面试',
  '这个思路比我看的教程清晰多了',
  '收藏了，回头再细看一遍',
  '有没有大佬说说三面一般问什么？',
  '整理得很详细，点赞',
  '看完受益匪浅，希望自己也能上岸'
]

const SEED_FLAG_PREFIX = 'interview_community_seeded:'

const hashString = (str: string): number => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// 可复现的伪随机数（mulberry32）
const mulberry32 = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hasSeededCommunity = (userId: string): boolean =>
  !!userId && localStorage.getItem(SEED_FLAG_PREFIX + userId) === '1'

const markSeeded = (userId: string): void => {
  try {
    localStorage.setItem(SEED_FLAG_PREFIX + userId, '1')
  } catch (error) {
    console.error('记录种子状态失败:', error)
  }
}

export const seedCommunity = (opts: {
  userId: string
  username: string
  articles: ArticleRowItem[]
}): number => {
  const { userId, username, articles } = opts
  if (!userId || hasSeededCommunity(userId)) return 0
  const pool = (articles || []).filter((a) => a && a.id && a.stem).slice(0, 30)
  if (!pool.length) return 0

  const rng = mulberry32(hashString(userId))
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  const targets = shuffled.slice(0, Math.min(3, shuffled.length))
  const now = Date.now()
  let created = 0

  targets.forEach((article, idx) => {
    const articleId = String(article.id)
    const mineId = `seed_${userId}_${idx}_mine`
    const replyId = `seed_${userId}_${idx}_reply`
    const existing = getComments(articleId)
    if (existing.some((c) => c.id === mineId || c.id === replyId)) return

    const mock = MOCK_USERS[Math.floor(rng() * MOCK_USERS.length)]!
    const mineText = MY_QUOTES[Math.floor(rng() * MY_QUOTES.length)]!
    const replyText = REPLIES[Math.floor(rng() * REPLIES.length)]!
    const hoursAgo = 2 + Math.floor(rng() * 72)
    const mineAt = formatCommentTime(new Date(now - (hoursAgo + 1) * 3600 * 1000))
    const replyAt = formatCommentTime(new Date(now - hoursAgo * 3600 * 1000))

    // 我的评论（种子）
    addComment(articleId, {
      id: mineId,
      userId,
      username,
      avatar: '',
      content: mineText,
      createdAt: mineAt,
      seed: true
    })
    // 他人在我的评论下回复
    const reply = addComment(articleId, {
      id: replyId,
      userId: mock.userId,
      username: mock.name,
      avatar: '',
      content: replyText,
      createdAt: replyAt,
      parentId: mineId,
      replyToName: username,
      seed: true
    })
    // 生成“收到的评论”通知
    addNotice(userId, {
      id: `seed_notice_${userId}_${idx}`,
      fromUserId: mock.userId,
      fromName: mock.name,
      articleId,
      articleTitle: article.stem,
      commentId: reply.id,
      quote: mineText,
      replyContent: replyText,
      createdAt: replyAt,
      read: false
    })

    // 随机再给这篇文章加 1~2 条其他用户的评论
    const extraCount = 1 + Math.floor(rng() * 2)
    for (let k = 0; k < extraCount; k++) {
      const extraId = `seed_${userId}_${idx}_other_${k}`
      if (getComments(articleId).some((c) => c.id === extraId)) continue
      const extraUser = MOCK_USERS[Math.floor(rng() * MOCK_USERS.length)]!
      const extraText = EXTRA_COMMENTS[Math.floor(rng() * EXTRA_COMMENTS.length)]!
      const extraAt = formatCommentTime(
        new Date(now - (hoursAgo + 2 + k) * 3600 * 1000)
      )
      addComment(articleId, {
        id: extraId,
        userId: extraUser.userId,
        username: extraUser.name,
        avatar: '',
        content: extraText,
        createdAt: extraAt,
        seed: true
      })
    }
    created += 1
  })

  if (created > 0) markSeeded(userId)
  return created
}
