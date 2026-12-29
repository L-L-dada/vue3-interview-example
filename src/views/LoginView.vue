<script setup lang="ts">
import { type LoginData } from '@/apis/user'
import { useUserStore } from '@/stores/user'
import { showSuccessToast } from 'vant'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getStoredLastUsername } from '@/utils/storage'

const router = useRouter()
const userStore = useUserStore()

// 每次进入都需重新登录：预填上一次登录的账号（不预填密码，也不再用公共测试账号）
const username = ref(getStoredLastUsername() || '')
const password = ref('')
const showPwd = ref(false)
const loading = ref(false)

const onSubmit = async (values: LoginData) => {
  if (loading.value) return
  try {
    loading.value = true
    await userStore.login(values)
    showSuccessToast('登录成功')
    router.push('/')
  } catch (error) {
    console.error('登录失败:', error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-view">
    <!-- 顶部品牌区 -->
    <div class="hero">
      <div class="hero-logo">面经</div>
      <h1 class="hero-title">欢迎回到面经</h1>
      <p class="hero-desc">真实大厂面经 · 看看别人被问了什么</p>
    </div>

    <!-- 登录卡片 -->
    <div class="login-card">
      <van-form @submit="onSubmit">
        <!-- 用户名：\w 字母数字_ -->
        <van-field
          v-model="username"
          name="username"
          left-icon="user-o"
          placeholder="请输入用户名"
          autocomplete="username"
          clearable
          :border="false"
          class="login-field"
          :rules="[
            { required: true, message: '请填写用户名' },
            { pattern: /^\w{5,}$/, message: '用户名至少包含5个字符' },
          ]"
        />
        <van-field
          v-model="password"
          :type="showPwd ? 'text' : 'password'"
          name="password"
          left-icon="lock"
          :right-icon="showPwd ? 'eye-o' : 'closed-eye'"
          placeholder="请输入密码"
          autocomplete="current-password"
          :border="false"
          class="login-field"
          @click-right-icon="showPwd = !showPwd"
          :rules="[
            { required: true, message: '请填写密码' },
            { pattern: /^\w{6,}$/, message: '密码至少包含6个字符' },
          ]"
        />
        <div class="submit-wrap">
          <van-button
            class="submit-btn"
            round
            block
            type="primary"
            native-type="submit"
            :loading="loading"
            loading-text="登录中..."
          >
            登 录
          </van-button>
        </div>
      </van-form>
      <div class="card-foot">
        <span>还没有账号？</span>
        <router-link class="link" to="/register">立即注册</router-link>
      </div>
    </div>

    <p class="tips">为确认是本人操作，每次进入都需要重新登录</p>
    <p class="tips tips-warn">请使用自己注册的账号登录：公共测试账号多人共用，会在别处登录时被挤下线</p>
    <p class="tips">登录即代表同意《用户协议》与《隐私政策》</p>
  </div>
</template>

<style lang="scss" scoped>
.login-view {
  min-height: 100vh;
  box-sizing: border-box;
  padding-bottom: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: linear-gradient(180deg, #f3e7d2 0%, #fbf4e6 45%, #f5eddc 100%);
}

.hero {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding: 42px 28px 48px;
  text-align: center;
  color: #fff;
  overflow: hidden;
  border-radius: 0 0 28px 28px;
  background: linear-gradient(150deg, #c9a06b 0%, #9c6b3f 58%, #7a4e28 100%);

  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.13);
  }

  &::before {
    width: 140px;
    height: 140px;
    right: -44px;
    top: -52px;
  }

  &::after {
    width: 90px;
    height: 90px;
    left: -30px;
    bottom: -34px;
  }

  .hero-logo {
    position: relative;
    width: 64px;
    height: 64px;
    margin: 0 auto 14px;
    line-height: 64px;
    border-radius: 20px;
    background: #fff;
    color: #9c6b3f;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 2px;
    box-shadow: 0 8px 20px rgba(90, 56, 24, 0.22);
  }

  .hero-title {
    position: relative;
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 1px;
  }

  .hero-desc {
    position: relative;
    margin: 8px 0 0;
    font-size: 12px;
    opacity: 0.9;
    letter-spacing: 0.5px;
  }
}

.login-card {
  position: relative;
  z-index: 1;
  width: calc(100% - 32px);
  box-sizing: border-box;
  margin-top: -24px;
  padding: 22px 16px 14px;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(156, 107, 63, 0.12);

  :deep(.login-field) {
    align-items: center;
    margin-bottom: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #fbf6ea;
    transition: box-shadow 0.2s;

    .van-field__left-icon {
      margin-right: 10px;
      color: #9c6b3f;
      font-size: 18px;
    }

    .van-field__right-icon {
      color: #c0b09e;
      font-size: 18px;
    }

    &:focus-within {
      background: #fbf4e6;
      box-shadow: inset 0 0 0 1px rgba(156, 107, 63, 0.55);
    }
  }
}

.submit-wrap {
  margin: 6px 0 4px;

  .submit-btn {
    height: 46px;
    border: none;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 4px;
    background: linear-gradient(90deg, #b98a5a 0%, #9c6b3f 100%);
    box-shadow: 0 8px 18px rgba(156, 107, 63, 0.32);
  }
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 0 2px;
  font-size: 13px;
  color: #9C8877;

  .link {
    margin-left: 4px;
    color: #9c6b3f;
    font-weight: 600;
    text-decoration: none;
  }
}

.tips {
  margin: 20px 16px 0;
  font-size: 11px;
  color: #c0b09e;
  text-align: center;

  &.tips-warn {
    margin-top: 8px;
    color: #b98a5a;
  }
}
</style>
