<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import ArticleItem from '@/components/ArticleItem.vue'
import {
  getArticlesCollectAPI,
  getArticlesLikeAPI,
  updateCollectAPI,
  updateLikeAPI,
  type ArticleRowItem
} from '@/apis/article'
import { showConfirmDialog, showFailToast, showSuccessToast, showToast } from 'vant'
import { computed, ref } from 'vue'

const props = defineProps<{
  title: string
  /** 1 = 喜欢，2 = 收藏 */
  optType: 1 | 2
}>()

const list = ref<ArticleRowItem[]>([])
const isLoading = ref(false)
const isFinished = ref(false)
const error = ref(false)
const page = ref(1)
// 批量删除后需要重新从第一页拉取时，用它强制重建 van-list
const listKey = ref(0)

const actionLabel = computed(() => (props.optType === 2 ? '收藏' : '喜欢'))

// 批量多选状态
const managing = ref(false)
const selectedIds = ref<string[]>([])
const allSelected = computed(
  () => list.value.length > 0 && selectedIds.value.length === list.value.length
)
const selectedItems = computed(() =>
  list.value.filter((item) => selectedIds.value.includes(String(item.id)))
)

const getList = async () => {
  try {
    error.value = false
    const res =
      props.optType === 2
        ? await getArticlesCollectAPI({ page: page.value })
        : await getArticlesLikeAPI({ page: page.value })
    if (page.value === 1) {
      list.value = res.data.rows
    } else {
      list.value.push(...res.data.rows)
    }
    page.value++
    if (page.value > res.data.pageTotal) {
      isFinished.value = true
    }
  } catch (err) {
    console.error('获取列表失败:', err)
    error.value = true
  } finally {
    isLoading.value = false
  }
}

const toggleManage = () => {
  managing.value = !managing.value
  selectedIds.value = []
}

const isSelected = (id: string | number): boolean => selectedIds.value.includes(String(id))

const toggleSelect = (id: string | number) => {
  const key = String(id)
  selectedIds.value = isSelected(key)
    ? selectedIds.value.filter((item) => item !== key)
    : [...selectedIds.value, key]
}

const toggleAll = () => {
  selectedIds.value = allSelected.value ? [] : list.value.map((item) => String(item.id))
}

// 管理模式下点击整行 = 勾选/取消勾选（捕获阶段拦截，避免触发卡片跳转详情）
const onRowClickCapture = (item: ArticleRowItem, e: MouseEvent) => {
  if (!managing.value) return
  e.preventDefault()
  e.stopPropagation()
  toggleSelect(item.id)
}

// 批量取消收藏 / 取消喜欢
const batchRemove = async () => {
  const targets = selectedItems.value
  if (!targets.length) {
    showToast(`请先选择要取消${actionLabel.value}的面经`)
    return
  }
  try {
    await showConfirmDialog({
      title: `取消${actionLabel.value}`,
      message: `确定取消${actionLabel.value}选中的 ${targets.length} 篇面经吗？`,
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想'
    })
  } catch (error) {
    return
  }

  const api = props.optType === 2 ? updateCollectAPI : updateLikeAPI
  const removed: string[] = []
  let failed = 0
  // 逐篇调用接口，避免并发过高
  for (const item of targets) {
    try {
      await api(String(item.id))
      removed.push(String(item.id))
    } catch (err) {
      failed++
      console.error(`取消${actionLabel.value}失败:`, err)
    }
  }

  if (removed.length) {
    list.value = list.value.filter((item) => !removed.includes(String(item.id)))
    showSuccessToast(`已取消${actionLabel.value} ${removed.length} 篇`)
  }
  if (failed) {
    showFailToast(`${failed} 篇操作失败，请稍后重试`)
  }
  selectedIds.value = []
  managing.value = false

  if (removed.length) {
    if (!isFinished.value) {
      // 后端列表删掉几条后后面数据会前移，重新从第一页加载避免漏掉
      list.value = []
      page.value = 1
      error.value = false
      isLoading.value = false
      listKey.value++
    }
  }
}

// ===== 批量分享 =====
const shareShow = ref(false)

const articleLink = (item: ArticleRowItem): string =>
  `${window.location.origin}${window.location.pathname}#/article/${item.id}`

const shareText = computed(() => {
  const lines = selectedItems.value.map(
    (item, index) => `${index + 1}. 《${item.stem}》\n${articleLink(item)}`
  )
  return `我在「面经」${actionLabel.value}了这些面试经验，推荐你也来看看：\n${lines.join('\n')}`
})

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

const shareSelected = () => {
  if (!selectedItems.value.length) {
    showToast(`请先选择要分享的${actionLabel.value}`)
    return
  }
  shareShow.value = true
}

const copyAllShareText = () => {
  copyText(shareText.value, `已复制 ${selectedItems.value.length} 篇分享文案`)
}

const copyOneLink = (item: ArticleRowItem) => {
  copyText(articleLink(item), '链接已复制')
}
</script>

<template>
  <div class="opt-list-view" :class="{ managing }">
    <van-nav-bar fixed :title="title">
      <template #left>
        <span v-if="list.length" class="manage-btn" role="button" @click="toggleManage">
          {{ managing ? '完成' : '管理' }}
        </span>
      </template>
      <template #right>
        <BrandLogo />
      </template>
    </van-nav-bar>

    <van-list
      :key="listKey"
      v-model:loading="isLoading"
      v-model:error="error"
      :finished="isFinished"
      finished-text="没有更多了"
      error-text="加载失败，点击重试"
      @load="getList"
    >
      <div
        v-for="item in list"
        :key="item.id"
        class="opt-row"
        :class="{ selecting: managing, selected: managing && isSelected(item.id) }"
        @click.capture="onRowClickCapture(item, $event)"
      >
        <van-checkbox
          v-if="managing"
          class="row-check"
          :model-value="isSelected(item.id)"
          icon-size="18px"
          checked-color="#9c6b3f"
          @click.stop="toggleSelect(item.id)"
        />
        <ArticleItem class="row-article" :article="item" />
      </div>
    </van-list>

    <!-- 批量操作栏 -->
    <div v-if="managing" class="batch-bar">
      <div class="batch-all" role="button" @click="toggleAll">
        <van-checkbox
          :model-value="allSelected"
          icon-size="18px"
          checked-color="#9c6b3f"
          @click.stop="toggleAll"
        />
        <span class="batch-all-text">全选</span>
      </div>
      <div class="batch-actions">
        <van-button
          class="batch-btn"
          size="small"
          round
          plain
          type="primary"
          :disabled="!selectedIds.length"
          @click="shareSelected"
        >
          分享{{ selectedIds.length ? `(${selectedIds.length})` : '' }}
        </van-button>
        <van-button
          class="batch-btn"
          size="small"
          round
          type="primary"
          color="#9c6b3f"
          :disabled="!selectedIds.length"
          @click="batchRemove"
        >
          取消{{ actionLabel }}{{ selectedIds.length ? `(${selectedIds.length})` : '' }}
        </van-button>
      </div>
    </div>

    <!-- 批量分享面板 -->
    <van-popup
      v-model:show="shareShow"
      position="bottom"
      round
      safe-area-inset-bottom
      class="opt-share-popup"
    >
      <div class="opt-share">
        <div class="share-head">
          <span class="share-title">分享选中的 {{ selectedItems.length }} 篇{{ actionLabel }}</span>
          <van-icon name="cross" class="share-close" @click="shareShow = false" />
        </div>
        <div class="share-list">
          <div v-for="(item, index) in selectedItems" :key="item.id" class="share-row">
            <span class="share-index">{{ index + 1 }}</span>
            <div class="share-info">
              <p class="share-name van-ellipsis">{{ item.stem }}</p>
              <p class="share-link van-ellipsis">{{ articleLink(item) }}</p>
            </div>
            <van-button
              class="share-copy-one"
              size="mini"
              round
              plain
              type="primary"
              @click="copyOneLink(item)"
            >
              复制链接
            </van-button>
          </div>
        </div>
        <div class="share-actions">
          <van-button class="share-copy-all" block round type="primary" @click="copyAllShareText">
            复制分享文案（含 {{ selectedItems.length }} 篇）
          </van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<style lang="scss" scoped>
.opt-list-view {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 44px 0 62px;
  background: #f5eddc;

  &.managing {
    padding-bottom: 122px;
  }

  .manage-btn {
    display: inline-block;
    padding: 6px 4px;
    font-size: 13px;
    font-weight: 600;
    color: #9c6b3f;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:active {
      opacity: 0.6;
    }
  }
}

.opt-row {
  display: flex;
  align-items: flex-start;
  background: var(--van-cell-background, #fff);
  border-bottom: 1px solid var(--van-cell-border-color, #f5efe4);
  transition: background 0.2s;

  .row-check {
    flex: none;
    margin-left: 10px;
    /* 与卡片标题行垂直对齐 */
    margin-top: 21px;
  }

  .row-article {
    flex: 1;
    min-width: 0;

    :deep(.title) {
      width: auto;
      max-width: 100%;
    }
  }

  &.selected {
    background: #fdf5e8;
  }
}

.batch-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 50px;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  background: #fffdf8;
  border-top: 1px solid #f1e6d2;
  box-shadow: 0 -4px 14px rgba(74, 51, 28, 0.08);

  .batch-all {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;

    .batch-all-text {
      font-size: 13px;
      color: #4a3524;
    }
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 8px;

    .batch-btn {
      height: 32px;
      padding: 0 14px;
      font-size: 12px;
    }
  }
}

.opt-share {
  box-sizing: border-box;
  max-height: 70vh;
  padding: 16px 16px 14px;
  display: flex;
  flex-direction: column;
  background: #fffdf8;

  .share-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    margin-bottom: 10px;

    .share-title {
      font-size: 15px;
      font-weight: 700;
      color: #3e2c1c;
    }

    .share-close {
      padding: 4px;
      font-size: 18px;
      color: #a89684;
      cursor: pointer;
    }
  }

  .share-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }

  .share-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 0;
    border-bottom: 1px solid #f3e7d2;

    &:last-child {
      border-bottom: none;
    }

    .share-index {
      flex: none;
      width: 18px;
      height: 18px;
      line-height: 18px;
      text-align: center;
      border-radius: 50%;
      background: #f3e7d2;
      color: #9c6b3f;
      font-size: 10px;
      font-weight: 700;
    }

    .share-info {
      flex: 1;
      min-width: 0;

      p {
        margin: 0;
      }

      .share-name {
        font-size: 13px;
        font-weight: 600;
        color: #4a3524;
      }

      .share-link {
        margin-top: 2px;
        font-size: 10px;
        color: #b3a28f;
      }
    }

    .share-copy-one {
      flex: none;
      padding: 0 10px;
      font-size: 11px;
    }
  }

  .share-actions {
    flex: none;
    margin-top: 12px;

    .share-copy-all {
      height: 40px;
      border: none;
      font-size: 14px;
      font-weight: 600;
      background: linear-gradient(90deg, #b98a5a 0%, #9c6b3f 100%);
    }
  }
}
</style>
