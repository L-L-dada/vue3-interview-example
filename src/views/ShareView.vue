<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import BackButton from '@/components/BackButton.vue'
import { computed, ref } from 'vue'
import { showSuccessToast, showToast } from 'vant'

interface ShareOption {
  name: string
  icon: string
  description?: string
}

const showSheet = ref(false)

// 分享链接（当前应用地址，指向面经首页）
const shareLink = computed(() => {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#/article`
})

// 邀请文案
const inviteText = computed(
  () =>
    `我在「面经」看真实的前端面试经历（字节、阿里、腾讯、百度……），推荐你也来看看：${shareLink.value}`
)

// 复制文本（优先 Clipboard API，降级 execCommand）
const copyText = async (text: string, tip = '已复制到剪贴板') => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const input = document.createElement('textarea')
      input.value = text
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
    }
    showSuccessToast(tip)
  } catch (error) {
    console.error('复制失败:', error)
    showToast('复制失败，请长按文字手动复制')
  }
}

// 分享面板选项
const shareOptions: ShareOption[] = [
  { name: '微信好友', icon: 'chat-o', description: '复制邀请文案，粘贴给好友' },
  { name: '朋友圈', icon: 'friends-o', description: '复制邀请文案，发到朋友圈' },
  { name: '复制链接', icon: 'link-o', description: '复制应用分享链接' },
  { name: '复制邀请文案', icon: 'notes-o', description: '带推荐语的完整文案' },
]

// 点击分享按钮：支持系统分享时优先调用，否则打开分享面板
const onShareClick = async () => {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: '面经', text: inviteText.value, url: shareLink.value })
      return
    } catch (error) {
      // 用户主动取消系统分享，不再弹出面板
      if ((error as Error)?.name === 'AbortError') return
    }
  }
  showSheet.value = true
}

// 选择分享方式
const onSelect = async (option: ShareOption) => {
  showSheet.value = false
  if (option.name === '复制链接') {
    await copyText(shareLink.value, '链接已复制')
    return
  }
  if (option.name === '复制邀请文案') {
    await copyText(inviteText.value, '邀请文案已复制')
    return
  }
  await copyText(inviteText.value, `已复制，快去${option.name}分享吧`)
}
</script>

<template>
  <div class="subpage share-view">
    <van-nav-bar title="推荐分享" fixed>
      <template #right>
        <BrandLogo />
      </template>
      <template #left>
        <BackButton />
      </template>
    </van-nav-bar>

    <!-- 品牌介绍卡片 -->
    <div class="share-card">
      <div class="logo">面经</div>
      <h2>推荐「面经」给好友</h2>
      <p>真实面经分享社区，一线大厂前端面经，和好友一起看面经、拿 offer</p>
      <div class="tags">
        <span>真实面经</span>
        <span>大厂面经</span>
        <span>收藏点赞</span>
        <span>评论交流</span>
      </div>
    </div>

    <!-- 分享链接 -->
    <van-cell-group inset class="share-link">
      <van-cell title="分享链接" :label="shareLink">
        <template #value>
          <van-button
            size="mini"
            round
            type="primary"
            plain
            @click="copyText(shareLink, '链接已复制')"
          >
            复制
          </van-button>
        </template>
      </van-cell>
    </van-cell-group>

    <!-- 分享按钮 -->
    <div class="share-actions">
      <van-button round block type="primary" icon="share-o" @click="onShareClick">
        分享给好友
      </van-button>
      <van-button
        class="second"
        round
        block
        plain
        type="primary"
        icon="notes-o"
        @click="copyText(inviteText, '邀请文案已复制')"
      >
        复制邀请文案
      </van-button>
    </div>

    <!-- 邀请文案 -->
    <div class="invite-box">
      <div class="invite-title">邀请文案</div>
      <p>{{ inviteText }}</p>
    </div>

    <!-- 分享面板 -->
    <van-share-sheet
      v-model:show="showSheet"
      title="分享给好友"
      :options="shareOptions"
      @select="onSelect"
    />
  </div>
</template>

<style lang="scss" scoped>
.subpage {
  min-height: 100vh;
  box-sizing: border-box;
  margin-top: 44px;
  padding: 14px 0 32px;
  background: #f5eddc;
}

.share-card {
  margin: 0 12px;
  padding: 24px 18px 20px;
  border-radius: 16px;
  text-align: center;
  color: #fff;
  background: linear-gradient(150deg, #c9a06b 0%, #9c6b3f 65%, #7a4e28 100%);
  box-shadow: 0 10px 24px rgba(156, 107, 63, 0.24);

  .logo {
    width: 56px;
    height: 56px;
    margin: 0 auto 12px;
    line-height: 56px;
    border-radius: 18px;
    background: #fff;
    color: #9c6b3f;
    font-size: 21px;
    font-weight: 800;
    letter-spacing: 2px;
    box-shadow: 0 6px 16px rgba(90, 56, 24, 0.2);
  }

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
  }

  p {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 1.6;
    opacity: 0.92;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 14px;

    span {
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.2);
      font-size: 11px;
      line-height: 1.5;
    }
  }
}

.share-link {
  margin-top: 14px;
  border-radius: 14px;
  overflow: hidden;

  :deep(.van-cell__label) {
    word-break: break-all;
    font-size: 11px;
    color: #a89684;
  }
}

.share-actions {
  margin: 16px 16px 0;

  .second {
    margin-top: 10px;
  }
}

.invite-box {
  margin: 16px 12px 0;
  padding: 14px 15px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

  .invite-title {
    font-size: 14px;
    font-weight: 700;
    color: #3e2c1c;
  }

  p {
    margin: 8px 0 0;
    font-size: 13px;
    line-height: 1.7;
    color: #6B5240;
    word-break: break-all;
  }
}
</style>
