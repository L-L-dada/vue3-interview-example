<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import BackButton from '@/components/BackButton.vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getNotices, markAllNoticesRead, markNoticeRead, type NoticeItem } from '@/utils/notify'
import { resolveUserAvatar } from '@/utils/presetAvatars'
import { showSuccessToast } from 'vant'

const router = useRouter()
const userStore = useUserStore()
const notices = ref<NoticeItem[]>([])

const unreadCount = computed(() => notices.value.filter((item) => !item.read).length)

const loadNotices = () => {
  notices.value = getNotices(userStore.userId)
}

onMounted(loadNotices)

// 点击一条通知：标为已读并跳到对应文章的这条回复
const openNotice = (item: NoticeItem) => {
  if (!item.read) {
    markNoticeRead(userStore.userId, item.id)
    item.read = true
  }
  router.push({
    path: `/article/${item.articleId}`,
    query: { comment: item.commentId }
  })
}

const readAll = () => {
  if (!unreadCount.value) return
  markAllNoticesRead(userStore.userId)
  notices.value.forEach((item) => {
    item.read = true
  })
  showSuccessToast('已全部标为已读')
}
</script>

<template>
  <div class="notice-view">
    <van-nav-bar fixed title="收到的评论">
      <template #right>
        <BrandLogo />
      </template>
      <template #left>
        <BackButton />
      </template>
    </van-nav-bar>

    <div class="notice-body">
      <div class="notice-summary">
        <span class="summary-text">
          共收到 <b>{{ notices.length }}</b> 条回复，未读 <b>{{ unreadCount }}</b> 条
        </span>
        <button
          v-if="notices.length"
          type="button"
          class="read-all"
          :disabled="!unreadCount"
          @click="readAll"
        >
          全部已读
        </button>
      </div>

      <div v-if="notices.length" class="notice-list">
        <div
          v-for="item in notices"
          :key="item.id"
          class="notice-card"
          :class="{ unread: !item.read }"
          role="button"
          @click="openNotice(item)"
        >
          <img class="n-avatar" :src="resolveUserAvatar(item.fromName)" alt="" />
          <div class="n-main">
            <div class="n-head">
              <span class="n-name">{{ item.fromName }}</span>
              <span class="n-act">回复了你的评论</span>
              <van-icon v-if="!item.read" name="chat" class="n-new" />
            </div>
            <p class="n-quote">“{{ item.quote }}”</p>
            <p class="n-reply">{{ item.replyContent }}</p>
            <div class="n-foot">
              <span class="n-from van-ellipsis">来自《{{ item.articleTitle }}》</span>
              <span class="n-time">{{ item.createdAt }}</span>
            </div>
            <div class="n-link">查看回复 <van-icon name="arrow" /></div>
          </div>
        </div>
      </div>

      <van-empty v-else image-size="80" description="还没有收到回复，去评论区和大家聊聊吧" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.notice-view {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 44px 0 70px;
  background: #f5eddc;
}

.notice-body {
  padding: 12px;
}

.notice-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding: 0 4px;

  .summary-text {
    font-size: 12px;
    color: #8a6a4d;

    b {
      color: #9c6b3f;
      font-weight: 700;
    }
  }

  .read-all {
    padding: 4px 10px;
    border: 1px solid rgba(156, 107, 63, 0.35);
    border-radius: 999px;
    background: #fffdf8;
    color: #9c6b3f;
    font-family: inherit;
    font-size: 11px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }
}

.notice-card {
  display: flex;
  margin-bottom: 10px;
  padding: 14px 13px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.15s, box-shadow 0.2s;

  &:active {
    transform: scale(0.99);
  }

  &.unread {
    background: #fffaf0;
    box-shadow: 0 4px 14px rgba(156, 107, 63, 0.12);
  }

  .n-avatar {
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    object-fit: cover;
  }

  .n-main {
    flex: 1;
    min-width: 0;
    padding-left: 10px;
  }

  .n-head {
    display: flex;
    align-items: center;
    gap: 5px;

    .n-name {
      max-width: 42%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 13px;
      font-weight: 700;
      color: #4a3524;
    }

    .n-act {
      flex: none;
      font-size: 12px;
      color: #a89684;
    }

    .n-new {
      flex: none;
      margin-left: 2px;
      font-size: 12px;
      color: #d07a35;
    }
  }

  .n-quote {
    margin: 8px 0 0;
    padding: 6px 9px;
    border-radius: 8px;
    background: #f7f0e4;
    font-size: 12px;
    line-height: 1.55;
    color: #9c8877;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .n-reply {
    margin: 7px 0 0;
    font-size: 13px;
    line-height: 1.65;
    color: #4a3524;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .n-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;

    .n-from {
      flex: 1;
      min-width: 0;
      font-size: 11px;
      color: #b3a28f;
    }

    .n-time {
      flex: none;
      font-size: 11px;
      color: #b3a28f;
    }
  }

  .n-link {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    margin-top: 6px;
    font-size: 12px;
    font-weight: 600;
    color: #9c6b3f;
  }
}
</style>
