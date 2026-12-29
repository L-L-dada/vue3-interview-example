import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { loginAPI, getUserProfileAPI, logoutAPI, type UserProfile } from '@/apis/user'
import { useArticleStore } from '@/stores/article'
import { resolveUserAvatar } from '@/utils/presetAvatars'
import {
  setStoredToken,
  getStoredToken,
  removeStoredToken,
  setStoredUserProfile,
  getStoredUserProfile,
  removeStoredUserProfile,
  getStoredCustomAvatar,
  setStoredCustomAvatar,
  removeStoredCustomAvatar,
  setStoredLastUsername,
  rememberAccount
} from '@/utils/storage'

// 默认头像：按用户名从预设风景头像里固定分配一张（未自定义头像时展示）

// 从 JWT 中解析用户 id：即使还没拿到用户资料，也能拿到稳定的用户标识（用于区分每个用户的头像/评论）
const parseUserIdFromToken = (raw: string): string => {
  try {
    const part = raw.split('.')[1]
    if (!part) return ''
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
    const payload = JSON.parse(new TextDecoder().decode(bytes))
    return payload && payload.id ? String(payload.id) : ''
  } catch (error) {
    return ''
  }
}

export const useUserStore = defineStore('user', () => {
  // 状态 - 初始化时从本地存储恢复数据
  const token = ref<string>(getStoredToken() || '')
  const userProfile = ref<UserProfile | null>(getStoredUserProfile() as UserProfile | null)

  // 当前用户唯一标识：资料里的 id > token 里的 id > 用户名
  const userId = computed(() => {
    const profileId = userProfile.value?.id
    if (profileId) return String(profileId)
    const fromToken = parseUserIdFromToken(token.value)
    if (fromToken) return fromToken
    return userProfile.value?.username || ''
  })

  // 用户自定义头像（本地保存的 base64），按用户隔离：每个用户只看自己的
  const customAvatar = ref<string>(getStoredCustomAvatar(userId.value))
  const isLogin = computed(() => !!token.value)

  // 切换账号时，加载对应用户自己的头像
  watch(userId, (id) => {
    customAvatar.value = id ? getStoredCustomAvatar(id) : ''
  })

  // 实际展示用的头像：自定义头像 > 按用户名分发的预设风景头像（接口默认图标不再使用）
  const effectiveAvatar = computed(
    () =>
      customAvatar.value ||
      resolveUserAvatar(userProfile.value?.username || userId.value, userProfile.value?.avatar)
  )

  // 登录
  const login = async (loginData: { username: string; password: string }) => {
    try {
      const res = await loginAPI(loginData)
      token.value = res.data.token
      setStoredToken(res.data.token)
      setStoredLastUsername(loginData.username)
      rememberAccount(loginData.username)
      // 换了账号：清掉上一个账号缓存的资料与文章列表，等页面重新拉取当前用户的资料与列表
      userProfile.value = null
      removeStoredUserProfile()
      useArticleStore().resetState()
      return res
    } catch (error) {
      throw error
    }
  }

  // 获取用户信息
  const getUserProfile = async () => {
    try {
      const res = await getUserProfileAPI()
      userProfile.value = res.data as unknown as UserProfile
      // 保存用户信息到本地存储
      setStoredUserProfile(res.data)
      return res
    } catch (error) {
      throw error
    }
  }

  // 设置自定义头像（只对当前用户生效，其它用户互不影响）
  const setCustomAvatar = (avatar: string): boolean => {
    const owner = userId.value
    if (!owner) return false
    setStoredCustomAvatar(owner, avatar)
    customAvatar.value = avatar
    return true
  }

  // 恢复默认头像
  const resetCustomAvatar = (): boolean => {
    const owner = userId.value
    if (!owner) return false
    removeStoredCustomAvatar(owner)
    customAvatar.value = ''
    return true
  }

  // 退出登录
  const logout = async () => {
    try {
      await logoutAPI()
    } catch (error) {
      console.error('退出登录失败:', error)
    } finally {
      // 无论接口是否成功，都清除本地登录数据；自定义头像按用户保留，下次登录还在
      token.value = ''
      userProfile.value = null
      customAvatar.value = ''
      removeStoredToken()
      removeStoredUserProfile()
      // 清掉文章列表缓存，避免换账号后首页仍展示上一次的列表
      useArticleStore().resetState()
    }
  }

  // 清除登录态（401 会话过期时由请求拦截器调用）。
  // 文章列表只清数据、不动 isLoading：401 发生时首页列表请求可能还在进行中，
  // 若把 isLoading 置回 false，van-list 会误以为可以继续加载，立刻再发一次列表请求。
  // 清空列表同时能保证重新登录后首页不会直接展示上一次会话的缓存。
  const clearUserProfile = () => {
    token.value = ''
    userProfile.value = null
    customAvatar.value = ''
    removeStoredToken()
    removeStoredUserProfile()
    useArticleStore().clearArticles()
  }

  return {
    token,
    userId,
    userProfile,
    customAvatar,
    effectiveAvatar,
    isLogin,
    login,
    logout,
    getUserProfile,
    setCustomAvatar,
    resetCustomAvatar,
    clearUserProfile
  }
})
