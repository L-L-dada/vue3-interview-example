<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import BackButton from '@/components/BackButton.vue'
import { getArticleDetailAPI, updateCollectAPI, updateLikeAPI, type Article } from '@/apis/article'
import { useUserStore } from '@/stores/user'
import { addComment, getComments, removeComment, type CommentItem } from '@/utils/comment'
import { showConfirmDialog, showSuccessToast, showToast } from 'vant'
import { getStoredCustomAvatar, getStoredLastUsername } from '@/utils/storage'
import { resolveUserAvatar } from '@/utils/presetAvatars'
import { computed, ref, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'

// 获取路由
const route = useRoute()
// 用户信息
const userStore = useUserStore()
// 文章详情
const article = ref<Article | null>(null)
// 评论列表（顶层评论 + 回复平铺存放）
const comments = ref<CommentItem[]>([])
// 评论输入内容
const commentText = ref('')
const submitting = ref(false)
// 正在回复的目标评论
const replyTarget = ref<{ rootId: string; username: string } | null>(null)
// 从“收到的评论”跳转过来时，需要高亮定位的评论/回复 id
const focusId = ref('')
let highlightTimer: ReturnType<typeof setTimeout> | undefined

// 当前用户 ID（优先资料里的 id，其次 JWT 里的 id，保证切换账号后仍能对应到各自的数据）
const currentUserId = computed(() => userStore.userId || 'local-user')

// 当前用户昵称：自己评论/回复时显示
const myName = computed(
  () =>
    userStore.userProfile?.name ||
    userStore.userProfile?.username ||
    getStoredLastUsername() ||
    '我'
)

// 评论输入框提示语
const editorPlaceholder = computed(() =>
  replyTarget.value ? `回复 @${replyTarget.value.username}：` : '说说你的看法…'
)

// 顶部评论列表：每条顶层评论带上它的回复（回复按时间从早到晚排列）
interface CommentThread {
  root: CommentItem
  replies: CommentItem[]
}

const commentThreads = computed<CommentThread[]>(() => {
  const roots = comments.value.filter((item) => !item.parentId)
  const replyMap = new Map<string, CommentItem[]>()
  comments.value.forEach((item) => {
    if (!item.parentId) return
    const list = replyMap.get(item.parentId) || []
    list.push(item)
    replyMap.set(item.parentId, list)
  })
  return roots.map((root) => {
    const replies = [...(replyMap.get(root.id) || [])]
      .reverse()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return { root, replies }
  })
})

// 评论头像：自己用当前头像；其它用户优先读他们各自保存的自定义头像
const commentAvatar = (item: CommentItem): string => {
  if (item.userId === currentUserId.value) return userStore.effectiveAvatar
  return getStoredCustomAvatar(item.userId) || resolveUserAvatar(item.username, item.avatar)
}

// 定位并高亮从通知点进来的那条回复
const focusQueryComment = () => {
  const target = String(route.query.comment || '')
  if (!target) return
  setTimeout(async () => {
    await nextTick()
    const el = document.getElementById(`comment-${target}`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    focusId.value = target
    clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => {
      focusId.value = ''
    }, 2800)
  }, 350)
}

// 获取面经详情
const getArticleDetail = async () => {
  try {
    // 获取面经详情API请求
    const res = await getArticleDetailAPI(route.params.id as string)
    const data = res.data
    // 接口实际返回：likeFlag / collectFlag 是 0 / 1，likeCount / views 是字符串，
    // 统一转成 boolean / number，避免页面里 `likeCount += 1` 变成字符串拼接
    article.value = {
      ...data,
      likeFlag: Boolean(Number(data.likeFlag)),
      collectFlag: Boolean(Number(data.collectFlag)),
      likeCount: Number(data.likeCount) || 0,
      views: Number(data.views) || 0
    }
    // 读取该文章的本地评论
    comments.value = getComments(String(route.params.id))
    focusQueryComment()
  } catch (error) {
    console.error('获取文章详情失败:', error)
  }
}

// 加载用户资料（用于评论昵称/头像），失败不阻塞页面
const loadUserProfile = async () => {
  if (userStore.userProfile) return
  try {
    await userStore.getUserProfile()
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 调用获取面经详情
onMounted(() => {
  getArticleDetail()
  loadUserProfile()
})

// 点赞 / 取消点赞
const toggleLike = async () => {
  if (!article.value) return
  const target = article.value
  const next = !target.likeFlag
  target.likeFlag = next
  target.likeCount += next ? 1 : -1
  try {
    await updateLikeAPI(target.id)
    if (next) {
      showSuccessToast('点赞成功')
    } else {
      showToast('取消点赞')
    }
  } catch (error) {
    // 请求失败，回滚状态
    target.likeFlag = !next
    target.likeCount += next ? -1 : 1
    console.error('点赞操作失败:', error)
  }
}

// 收藏 / 取消收藏
const toggleCollect = async () => {
  if (!article.value) return
  const target = article.value
  const next = !target.collectFlag
  target.collectFlag = next
  try {
    await updateCollectAPI(target.id)
    if (next) {
      showSuccessToast('收藏成功')
    } else {
      showToast('取消收藏')
    }
  } catch (error) {
    target.collectFlag = !next
    console.error('收藏操作失败:', error)
  }
}

// 发布评论 / 回复
const submitComment = () => {
  const content = commentText.value.trim()
  if (!content) {
    showToast(replyTarget.value ? '请输入回复内容' : '请输入评论内容')
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    const isReply = !!replyTarget.value
    const item = addComment(String(route.params.id), {
      userId: currentUserId.value,
      username: myName.value,
      avatar: userStore.effectiveAvatar,
      content,
      ...(isReply
        ? { parentId: replyTarget.value!.rootId, replyToName: replyTarget.value!.username }
        : {})
    })
    comments.value = [item, ...comments.value]
    commentText.value = ''
    const repliedName = replyTarget.value?.username
    replyTarget.value = null
    showSuccessToast(isReply ? `已回复 @${repliedName}` : '评论成功')
  } finally {
    submitting.value = false
  }
}

// 点击某条评论/回复的“回复”：把它设为回复目标（回复的回复也归到同一条顶层评论下）
const startReply = (item: CommentItem) => {
  replyTarget.value = {
    rootId: item.parentId || item.id,
    username: item.username
  }
  const input = document.querySelector<HTMLTextAreaElement>('.comment-input textarea')
  input?.focus()
}

const cancelReply = () => {
  replyTarget.value = null
}

// 删除自己的评论（顶层评论删除时，其下回复一并删除）
const onDeleteComment = async (item: CommentItem) => {
  try {
    await showConfirmDialog({
      title: item.parentId ? '删除回复' : '删除评论',
      message: item.parentId ? '确定删除这条回复吗？' : '确定删除这条评论吗？删除后其下的回复也会一并删除',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    if (removeComment(String(route.params.id), item.id, currentUserId.value)) {
      comments.value = comments.value.filter(
        (c) => c.id !== item.id && !(!item.parentId && c.parentId === item.id)
      )
      if (replyTarget.value && replyTarget.value.rootId === item.id) {
        replyTarget.value = null
      }
      showToast('已删除')
    }
  } catch (error) {
    // 点击取消，不做处理
  }
}
</script>

<template>
  <div class="article-view">
    <!-- 顶部导航栏 -->
    <van-nav-bar title="面经详情" fixed>
      <template #right>
        <BrandLogo />
      </template>
      <template #left>
        <BackButton />
      </template>
    </van-nav-bar>
    <!-- 文章详情头部 -->
    <van-skeleton v-if="!article?.stem" style="padding: 0 15px">
      <template #template>
        <div style="padding: 20px 0; width: 100%">
          <van-skeleton-title />
          <van-skeleton-paragraph />
          <van-skeleton style="padding: 10px 0" title avatar :row="3" />
        </div>
      </template>
    </van-skeleton>

    <template v-else>
      <article class="article-card">
        <header class="header">
          <h1 class="header-title">{{ article.stem }}</h1>
          <div class="meta">
            <!-- 作者头像 -->
            <img class="author-avatar" :src="resolveUserAvatar(article.creator, article.avatar)" alt="" />
            <div class="meta-text">
              <span class="creator">{{ article.creator }}</span>
              <span class="other">
                {{ article.createdAt }} · {{ article.views }} 浏览 · {{ article.likeCount }} 点赞
              </span>
            </div>
          </div>
        </header>

        <main class="body">
          <div v-html="article.content"></div>
        </main>
      </article>

      <!-- 评论区 -->
      <section class="comment-section">
        <div class="section-title">
          评论
          <span class="count">{{ comments.length }}</span>
        </div>

        <div v-if="replyTarget" class="reply-bar">
          <span class="reply-text">正在回复 <b>@{{ replyTarget.username }}</b></span>
          <span class="reply-cancel" @click="cancelReply">取消回复</span>
        </div>

        <div class="comment-editor">
          <img class="my-avatar" :src="userStore.effectiveAvatar" alt="" />
          <van-field
            v-model="commentText"
            class="comment-input"
            type="textarea"
            rows="2"
            autosize
            maxlength="300"
            show-word-limit
            :placeholder="editorPlaceholder"
          />
        </div>
        <div class="comment-submit">
          <van-button
            size="small"
            round
            type="primary"
            :loading="submitting"
            @click="submitComment"
          >
            {{ replyTarget ? '发布回复' : '发布评论' }}
          </van-button>
        </div>

        <div v-if="comments.length" class="comment-list">
          <div
            v-for="thread in commentThreads"
            :key="thread.root.id"
            class="comment-block"
          >
            <div
              :id="`comment-${thread.root.id}`"
              class="comment-item"
              :class="{ highlight: focusId === thread.root.id }"
            >
              <img class="c-avatar" :src="commentAvatar(thread.root)" alt="" />
              <div class="c-main">
                <div class="c-head">
                  <span class="c-name">{{ thread.root.username }}</span>
                  <span class="c-time">{{ thread.root.createdAt }}</span>
                </div>
                <p class="c-content">{{ thread.root.content }}</p>
                <div class="c-actions">
                  <span class="c-act" @click="startReply(thread.root)">回复</span>
                  <span
                    v-if="thread.root.userId === currentUserId"
                    class="c-act c-del"
                    @click="onDeleteComment(thread.root)"
                  >
                    删除
                  </span>
                </div>
              </div>
            </div>

            <!-- 楼中楼回复 -->
            <div v-if="thread.replies.length" class="reply-list">
              <div
                v-for="reply in thread.replies"
                :key="reply.id"
                :id="`comment-${reply.id}`"
                class="reply-item"
                :class="{ highlight: focusId === reply.id }"
              >
                <img class="r-avatar" :src="commentAvatar(reply)" alt="" />
                <div class="r-main">
                  <div class="c-head">
                    <span class="c-name">{{ reply.username }}</span>
                    <span class="c-time">{{ reply.createdAt }}</span>
                  </div>
                  <p class="c-content">
                    <span class="c-to">回复 @{{ reply.replyToName || thread.root.username }}</span>
                    {{ reply.content }}
                  </p>
                  <div class="c-actions">
                    <span class="c-act" @click="startReply(reply)">回复</span>
                    <span
                      v-if="reply.userId === currentUserId"
                      class="c-act c-del"
                      @click="onDeleteComment(reply)"
                    >
                      删除
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <van-empty v-else :image-size="70" description="还没有评论，来抢沙发吧" />
      </section>

      <!-- 右下角悬浮操作：点赞 / 收藏 -->
      <div class="opt">
        <button
          type="button"
          class="opt-btn"
          :class="{ active: article.likeFlag }"
          aria-label="点赞"
          @click="toggleLike"
        >
          <van-icon :name="article.likeFlag ? 'like' : 'like-o'" />
          <span class="opt-count">{{ article.likeCount }}</span>
        </button>
        <button
          type="button"
          class="opt-btn"
          :class="{ active: article.collectFlag }"
          aria-label="收藏"
          @click="toggleCollect"
        >
          <van-icon :name="article.collectFlag ? 'star' : 'star-o'" />
          <span class="opt-count">{{ article.collectFlag ? '已收藏' : '收藏' }}</span>
        </button>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.article-view {
  min-height: 100vh;
  box-sizing: border-box;
  margin-top: 44px;
  padding: 12px 12px 96px;
  background: #f5eddc;
}

.article-card,
.comment-section {
  box-sizing: border-box;
  padding: 18px 15px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);
}

.header {
  width: 100%;

  .header-title {
    margin: 0 0 14px;
    font-size: 21px;
    font-weight: 700;
    line-height: 1.4;
    color: #3e2c1c;
  }

  .meta {
    display: flex;
    align-items: center;
  }

  .author-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    overflow: hidden;
    flex: none;
  }

  .meta-text {
    display: flex;
    flex-direction: column;
    padding-left: 10px;
    overflow: hidden;

    .creator {
      font-size: 13px;
      font-weight: 600;
      color: #4A3524;
      line-height: 1.4;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .other {
      margin-top: 2px;
      font-size: 11px;
      color: #a89684;
      line-height: 1.4;
    }
  }
}

.body {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #f1e6d2;
  font-size: 14px;
  color: #5c4735;
  line-height: 1.8;
  word-break: break-word;

  :deep(p) {
    margin: 0 0 10px;
  }

  :deep(img) {
    max-width: 100%;
    height: auto;
    border-radius: 8px;
  }
}

.comment-section {
  margin-top: 12px;

  .section-title {
    display: flex;
    align-items: center;
    margin-bottom: 14px;
    font-size: 15px;
    font-weight: 700;
    color: #3e2c1c;

    .count {
      margin-left: 6px;
      padding: 1px 8px;
      border-radius: 999px;
      background: #f3e7d2;
      color: #9c6b3f;
      font-size: 11px;
      font-weight: 600;
    }
  }

  .reply-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    padding: 6px 10px;
    border-radius: 8px;
    background: #fbf1e1;
    font-size: 12px;
    color: #8a6a4d;

    b {
      color: #9c6b3f;
    }

    .reply-cancel {
      flex: none;
      margin-left: 10px;
      color: #b98a5a;
      cursor: pointer;
    }
  }

  .comment-editor {
    display: flex;
    align-items: flex-start;

    .my-avatar {
      flex: none;
      width: 32px;
      height: 32px;
      margin-top: 3px;
      border-radius: 50%;
      object-fit: cover;
    }

    .comment-input {
      flex: 1;
      margin-left: 10px;
      padding: 9px 11px;
      border-radius: 10px;
      background: #fbf6ea;

      :deep(.van-field__control) {
        font-size: 13px;
        line-height: 1.5;
        color: #4A3524;
      }
    }
  }

  .comment-submit {
    display: flex;
    justify-content: flex-end;
    margin-top: 8px;

    .van-button {
      padding: 0 18px;
    }
  }

  .comment-list {
    margin-top: 14px;
  }

  .comment-block {
    padding: 13px 0;
    border-bottom: 1px solid #fbf6ea;

    &:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
  }

  .comment-item {
    display: flex;
    margin: -4px -6px;
    padding: 4px 6px;

    .c-avatar {
      flex: none;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      object-fit: cover;
    }

    .c-main {
      flex: 1;
      min-width: 0;
      padding-left: 10px;
    }
  }

  .c-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    .c-name {
      font-size: 13px;
      font-weight: 600;
      color: #4A3524;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .c-time {
      flex: none;
      font-size: 11px;
      color: #b3a28f;
    }
  }

  .c-content {
    margin: 6px 0 0;
    font-size: 13px;
    line-height: 1.65;
    color: #6B5240;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .c-to {
    margin-right: 2px;
    color: #9c6b3f;
    font-weight: 600;
  }

  .c-actions {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 6px;

    .c-act {
      font-size: 11px;
      color: #9c6b3f;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;

      &:active {
        opacity: 0.6;
      }
    }
  }

  .reply-list {
    margin: 8px 0 0 44px;
    padding: 2px 10px;
    border-radius: 10px;
    background: #fbf6ea;
  }

  .reply-item {
    display: flex;
    padding: 9px 0;
    border-bottom: 1px solid #f3e7d2;

    &:last-child {
      border-bottom: none;
    }

    .r-avatar {
      flex: none;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      object-fit: cover;
    }

    .r-main {
      flex: 1;
      min-width: 0;
      padding-left: 8px;

      .c-head .c-name {
        font-size: 12px;
      }

      .c-content {
        margin-top: 3px;
        font-size: 12px;
        color: #5c4735;
      }
    }
  }

  .comment-item,
  .reply-item {
    border-radius: 8px;
    transition: background 0.4s ease, box-shadow 0.4s ease;

    &.highlight {
      background: #fdeed5;
      box-shadow: 0 0 0 3px rgba(185, 138, 90, 0.28);
    }
  }
}

.opt {
  position: fixed;
  right: 14px;
  bottom: 24px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .opt-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: #fff;
    color: #7A6250;
    font-family: inherit;
    box-shadow: 0 4px 14px rgba(74, 51, 28, 0.14);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.15s, background 0.2s, color 0.2s;

    &:active {
      transform: scale(0.92);
    }

    .van-icon {
      font-size: 20px;
      line-height: 1;
    }

    .opt-count {
      margin-top: 2px;
      font-size: 9px;
      line-height: 1;
    }

    &.active {
      background: linear-gradient(135deg, #b98a5a 0%, #9c6b3f 100%);
      color: #fff;
      box-shadow: 0 6px 16px rgba(156, 107, 63, 0.38);
    }
  }
}
</style>
