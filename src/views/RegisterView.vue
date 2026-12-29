<script setup lang="ts">
import { registerAPI, type RegisterData } from '@/apis/user'
import { showLoadingToast, showSuccessToast } from 'vant'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { rememberAccount, setStoredLastUsername } from '@/utils/storage'

const router = useRouter()
const username = ref('')
const password = ref('')
const submitting = ref(false)

// 接口规则：用户名至少 5 个字符、密码至少 6 个字符，中文、字母、数字、符号都可以
// （之前用 /^\w{5,}$/ 会把中文用户名、带特殊字符的密码误判为不合法）
const usernameRules = [
  { required: true, message: '请填写用户名' },
  {
    validator: (val: string) => val.trim().length >= 5,
    message: '用户名至少 5 个字符（中文、字母、数字、下划线均可）'
  }
]
const passwordRules = [
  { required: true, message: '请填写密码' },
  {
    validator: (val: string) => val.length >= 6,
    message: '密码至少 6 个字符（字母、数字、符号均可）'
  }
]

const onSubmit = async (values: RegisterData) => {
  if (submitting.value) return
  submitting.value = true
  try {
    // 用户名去掉首尾空格，密码保持原样
    const payload: RegisterData = {
      username: values.username.trim(),
      password: values.password
    }
    // 显示加载中
    showLoadingToast({
      message: '注册中...', // 提示信息
      forbidClick: true, // 禁止点击
    })
    // 往后台发送注册请求了
    await registerAPI(payload)
    // 注册成功
    showSuccessToast('注册成功')
    // 记住刚注册的账号，回到登录页可直接点选/预填
    setStoredLastUsername(payload.username)
    rememberAccount(payload.username)
    // 跳转到登录页
    router.push('/login')
  } catch (error) {
    console.error('注册失败:', error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="register-view">
    <!-- 导航栏部分 -->
    <van-nav-bar title="面经注册" />

    <!-- 表单部分 -->
    <van-form @submit="onSubmit">
      <!-- 输入框组件 -->
      <van-field
        v-model="username"
        name="username"
        label="用户名"
        placeholder="至少 5 个字符，支持中文"
        autocomplete="username"
        :rules="usernameRules"
      />
      <van-field
        v-model="password"
        type="password"
        name="password"
        label="密码"
        placeholder="至少 6 个字符"
        autocomplete="new-password"
        :rules="passwordRules"
      />
      <div style="margin: 16px">
        <van-button block type="primary" native-type="submit" :loading="submitting"> 注册 </van-button>
      </div>
    </van-form>
    <p class="tips">用户名至少 5 个字符、密码至少 6 个字符；中文、字母、数字和常见符号都可以</p>
    <router-link class="link" to="/login">有账号，去登录</router-link>
  </div>
</template>

<style lang="scss" scoped>
.link {
  color: #9C6B3F;
  font-size: 12px;
  padding-right: 20px;
  float: right;
}

.tips {
  margin: 4px 16px 0;
  padding-right: 84px;
  font-size: 11px;
  line-height: 1.6;
  color: #b3a28f;
}
</style>
