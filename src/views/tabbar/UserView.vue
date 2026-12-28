<script setup lang="ts">
import { onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import {
  showConfirmDialog,
  showFailToast,
  showSuccessToast,
  showToast,
  type UploaderFileListItem
} from 'vant'
import { useRouter } from 'vue-router'

const router = useRouter()
const userStore = useUserStore()

onMounted(() => {
  // 失败（如 token 过期）由响应拦截器统一提示并跳登录页，这里捕获避免未处理的 Promise 拒绝
  userStore.getUserProfile().catch(() => {})
})

// 把 File 读成 dataURL
const readFileAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}

// 居中裁剪为正方形并压缩为 200x200 的 JPEG，避免 localStorage 过大
const resizeToSquare = (src: string, size = 200): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('无法创建画布'))
        return
      }
      const side = Math.min(img.width, img.height)
      const sx = (img.width - side) / 2
      const sy = (img.height - side) / 2
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
      resolve(canvas.toDataURL('image/jpeg', 0.86))
    }
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

// 选择图片后：压缩 -> 保存到 userStore（localStorage 持久化）
const onAfterRead = async (item: UploaderFileListItem | UploaderFileListItem[]) => {
  const first = Array.isArray(item) ? item[0] : item
  if (!first) return
  try {
    const src =
      typeof first.content === 'string' && first.content
        ? first.content
        : first.file
          ? await readFileAsDataURL(first.file)
          : ''
    if (!src) throw new Error('无法读取图片')
    const dataUrl = await resizeToSquare(src)
    const saved = userStore.setCustomAvatar(dataUrl)
    if (!saved) throw new Error('未获取到当前用户信息')
    showSuccessToast('头像已更新')
  } catch (error) {
    console.error('头像更新失败:', error)
    showFailToast('头像更新失败，请换一张图片试试')
  }
}

const onOversize = () => {
  showToast('图片不能超过 2MB')
}

// 恢复默认头像
const resetAvatar = async () => {
  try {
    await showConfirmDialog({
      title: '恢复默认头像',
      message: '确定要恢复为默认头像吗？',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    if (!userStore.resetCustomAvatar()) throw new Error('未获取到当前用户信息')
    showSuccessToast('已恢复默认头像')
  } catch (error) {
    // 用户取消
  }
}

// 退出登录功能
const handleLogout = async () => {
  try {
    // 二次确认弹窗
    await showConfirmDialog({
      closeOnClickOverlay: true,
      title: '退出登录',
      message: '确定要退出登录吗？',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })

    // 用户确认后，调用退出登录API
    await userStore.logout()

    // 显示成功提示
    showSuccessToast('退出登录成功')

    // 跳转到登录页面
    router.push('/login')
  } catch (error) {
    // 用户点击取消或其他错误，不做处理
    console.log('用户取消退出登录')
  }
}
</script>

<template>
  <div class="user-page">
    <!-- 个人信息卡片 -->
    <div class="profile-card">
      <van-uploader
        class="avatar-uploader"
        accept="image/*"
        :preview-image="false"
        :max-size="2 * 1024 * 1024"
        @oversize="onOversize"
        :after-read="onAfterRead"
      >
        <div class="avatar-wrap">
          <van-image class="avatar" round fit="cover" :src="userStore.effectiveAvatar" alt="" />
          <span class="avatar-edit">
            <van-icon name="photograph" />
          </span>
        </div>
      </van-uploader>
      <div class="profile-info">
        <h3>{{ userStore.userProfile?.username || '面经用户' }}</h3>
        <p>点击头像设置专属头像</p>
      </div>
    </div>

    <!-- 快捷入口 -->
    <van-grid class="menu-grid" clickable :column-num="3" :border="false">
      <van-grid-item icon="clock-o" text="历史记录" to="/" />
      <van-grid-item icon="bookmark-o" text="我的收藏" to="/collect" />
      <van-grid-item icon="thumb-circle-o" text="我的点赞" to="/like" />
    </van-grid>

    <!-- 功能列表 -->
    <van-cell-group inset class="menu-list">
      <van-cell title="推荐分享" icon="share-o" is-link to="/share" />
      <van-cell title="意见反馈" icon="edit" is-link to="/feedback" />
      <van-cell title="关于我们" icon="info-o" is-link to="/about" />
      <van-cell
        v-if="userStore.customAvatar"
        title="恢复默认头像"
        icon="revoke"
        is-link
        @click="resetAvatar"
      />
      <van-cell title="退出登录" icon="close" is-link @click="handleLogout" />
    </van-cell-group>
  </div>
</template>

<style lang="scss" scoped>
.user-page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 16px 12px 70px;
  background: #f5eddc;

  .profile-card {
    display: flex;
    align-items: center;
    padding: 20px 16px;
    border-radius: 16px;
    background: linear-gradient(135deg, #c9a06b 0%, #9c6b3f 100%);
    box-shadow: 0 10px 24px rgba(156, 107, 63, 0.24);

    :deep(.avatar-uploader) {
      flex: none;
      width: auto;
    }

    .avatar-wrap {
      position: relative;
      width: 72px;
      height: 72px;

      .avatar {
        width: 72px;
        height: 72px;
        border: 3px solid rgba(255, 255, 255, 0.85);
        border-radius: 50%;
        overflow: hidden;
        box-sizing: border-box;
        background: #fff;
      }

      .avatar-edit {
        position: absolute;
        right: -2px;
        bottom: -2px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #fff;
        color: #9c6b3f;
        font-size: 13px;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
      }
    }

    .profile-info {
      flex: 1;
      min-width: 0;
      padding-left: 16px;
      color: #fff;

      h3 {
        margin: 0;
        font-size: 19px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      p {
        margin: 6px 0 0;
        font-size: 12px;
        opacity: 0.88;
      }
    }
  }

  .menu-grid {
    margin-top: 12px;
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

    :deep(.van-grid-item__content) {
      padding: 16px 8px;
    }

    :deep(.van-grid-item__text) {
      margin-top: 6px;
      font-size: 12px;
      color: #5c4735;
    }

    :deep(.van-grid-item__icon) {
      color: #9c6b3f;
      font-size: 24px;
    }
  }

  .menu-list {
    margin-top: 12px;
    overflow: hidden;
    border-radius: 14px;
    box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

    :deep(.van-cell__left-icon) {
      color: #9c6b3f;
      font-size: 17px;
      margin-right: 8px;
    }
  }
}
</style>
