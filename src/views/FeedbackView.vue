<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import BackButton from '@/components/BackButton.vue'
import { computed, onMounted, ref } from 'vue'
import { showSuccessToast, showToast } from 'vant'

interface FeedbackItem {
  id: string
  type: string
  content: string
  contact: string
  createdAt: string
}

const FEEDBACK_KEY = 'interview_feedback_list'
const typeOptions = ['功能建议', '问题反馈', '内容纠错', '其他'] as const
type FeedbackType = (typeof typeOptions)[number]

const currentType = ref<FeedbackType>(typeOptions[0])
const content = ref('')
const contact = ref('')
const submitting = ref(false)
const history = ref<FeedbackItem[]>([])

// 至少 5 个字才允许提交
const canSubmit = computed(() => content.value.trim().length >= 5)

const formatTime = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

const loadHistory = () => {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY)
    const data = raw ? JSON.parse(raw) : []
    history.value = Array.isArray(data) ? data : []
  } catch (error) {
    console.error('读取反馈记录失败:', error)
    history.value = []
  }
}

onMounted(loadHistory)

// 提交反馈（接口未提供反馈服务，保存在本地并展示提交记录）
const onSubmit = async () => {
  const text = content.value.trim()
  if (text.length < 5) {
    showToast('反馈内容至少填写 5 个字')
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const item: FeedbackItem = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: currentType.value,
      content: text,
      contact: contact.value.trim(),
      createdAt: formatTime(new Date())
    }
    history.value = [item, ...history.value].slice(0, 20)
    try {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify(history.value))
    } catch (error) {
      console.error('保存反馈失败:', error)
    }
    // 重置表单
    content.value = ''
    contact.value = ''
    currentType.value = typeOptions[0]
    showSuccessToast('提交成功，感谢反馈')
  } catch (error) {
    console.error('提交反馈失败:', error)
    showToast('提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="subpage feedback-view">
    <van-nav-bar title="意见反馈" fixed>
      <template #right>
        <BrandLogo />
      </template>
      <template #left>
        <BackButton />
      </template>
    </van-nav-bar>

    <van-form @submit="onSubmit">
      <div class="card">
        <div class="label">反馈类型</div>
        <div class="type-list">
          <span
            v-for="item in typeOptions"
            :key="item"
            class="type-item"
            :class="{ active: currentType === item }"
            @click="currentType = item"
          >
            {{ item }}
          </span>
        </div>

        <van-field
          v-model="content"
          class="fb-field"
          type="textarea"
          rows="4"
          maxlength="500"
          show-word-limit
          placeholder="请详细描述你遇到的问题或建议（至少 5 个字）"
        />
        <van-field
          v-model="contact"
          class="fb-field"
          maxlength="50"
          clearable
          placeholder="联系方式（手机号 / 邮箱 / 微信，选填）"
        />
      </div>

      <div class="submit-wrap">
        <van-button
          round
          block
          type="primary"
          native-type="submit"
          :loading="submitting"
          loading-text="提交中..."
          :disabled="!canSubmit"
        >
          提交反馈
        </van-button>
        <p class="hint">我们会认真阅读每一条反馈，并在 1~3 个工作日内处理</p>
      </div>
    </van-form>

    <!-- 反馈记录 -->
    <div v-if="history.length" class="history">
      <div class="section-title">我的反馈记录</div>
      <div v-for="item in history" :key="item.id" class="history-item">
        <div class="h-head">
          <span class="h-type">{{ item.type }}</span>
          <span class="h-time">{{ item.createdAt }}</span>
        </div>
        <p class="h-content">{{ item.content }}</p>
        <p v-if="item.contact" class="h-contact">联系方式：{{ item.contact }}</p>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.subpage {
  min-height: 100vh;
  box-sizing: border-box;
  margin-top: 44px;
  padding: 14px 12px 32px;
  background: #f5eddc;
}

.card {
  padding: 16px 15px 6px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

  .label {
    margin-bottom: 10px;
    font-size: 13px;
    font-weight: 600;
    color: #4A3524;
  }

  .type-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;

    .type-item {
      padding: 6px 14px;
      border-radius: 999px;
      background: #f5eddc;
      color: #7A6250;
      font-size: 12px;
      line-height: 1.4;
      transition: all 0.2s;
      cursor: pointer;

      &.active {
        background: #f3e7d2;
        color: #9c6b3f;
        font-weight: 600;
        box-shadow: inset 0 0 0 1px rgba(156, 107, 63, 0.5);
      }
    }
  }

  :deep(.fb-field) {
    margin-bottom: 12px;
    padding: 10px 12px;
    border-radius: 10px;
    background: #fbf6ea;

    .van-field__control {
      font-size: 13px;
      line-height: 1.6;
      color: #4A3524;
    }
  }
}

.submit-wrap {
  margin-top: 16px;
  padding: 0 4px;

  .van-button {
    height: 44px;
    border: none;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 1px;
    background: linear-gradient(90deg, #b98a5a 0%, #9c6b3f 100%);
    box-shadow: 0 8px 18px rgba(156, 107, 63, 0.28);
  }

  .hint {
    margin: 10px 0 0;
    font-size: 11px;
    color: #c0b09e;
    text-align: center;
  }
}

.history {
  margin-top: 20px;

  .section-title {
    margin-bottom: 10px;
    padding-left: 4px;
    font-size: 14px;
    font-weight: 700;
    color: #3e2c1c;
  }

  .history-item {
    margin-bottom: 10px;
    padding: 13px 15px;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

    .h-head {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .h-type {
        padding: 2px 8px;
        border-radius: 999px;
        background: #f3e7d2;
        color: #9c6b3f;
        font-size: 11px;
        font-weight: 600;
      }

      .h-time {
        font-size: 11px;
        color: #b3a28f;
      }
    }

    .h-content {
      margin: 8px 0 0;
      font-size: 13px;
      line-height: 1.65;
      color: #6B5240;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .h-contact {
      margin: 6px 0 0;
      font-size: 11px;
      color: #a89684;
    }
  }
}
</style>
