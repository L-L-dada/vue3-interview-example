import type { UserProfile } from "@/apis/user"

// 存储工具函数
const TOKEN_KEY = 'interview_token'
const USER_PROFILE_KEY = 'interview_user_profile'
// 上一次登录的用户名（用于重新登录时预填账号）
const LAST_USERNAME_KEY = 'interview_last_username'
// 本机登录成功过的账号列表（登录页“已有账号”快捷填入）
const KNOWN_ACCOUNTS_KEY = 'interview_known_accounts'
// 每个用户各自的自定义头像：interview_custom_avatar:<userId>
// 兼容旧版单 Key（interview_custom_avatar），读取时自动迁移到当前用户名下
const LEGACY_CUSTOM_AVATAR_KEY = 'interview_custom_avatar'
const CUSTOM_AVATAR_PREFIX = 'interview_custom_avatar:'

/**
 * 把自定义头像 key 归一化（空值返回空字符串）
 */
const avatarOwnerKey = (owner: string): string => String(owner || '').trim()

/**
 * 获取token
 */
export const getStoredToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY)
}

/**
 * 设置token
 */
export const setStoredToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token)
}

/**
 * 删除token
 */
export const removeStoredToken = (): void => {
  localStorage.removeItem(TOKEN_KEY)
}

/**
 * 获取上一次登录的用户名
 */
export const getStoredLastUsername = (): string => {
  return localStorage.getItem(LAST_USERNAME_KEY) || ''
}

/**
 * 保存上一次登录的用户名
 */
export const setStoredLastUsername = (username: string): void => {
  if (!username) return
  localStorage.setItem(LAST_USERNAME_KEY, username)
}

/**
 * 获取本机登录成功过的账号列表（最近登录的在前）
 */
export const getKnownAccounts = (): string[] => {
  try {
    const raw = localStorage.getItem(KNOWN_ACCOUNTS_KEY)
    const data = raw ? JSON.parse(raw) : []
    return Array.isArray(data) ? data.filter((u) => typeof u === 'string' && u) : []
  } catch (error) {
    console.error('读取已有账号失败:', error)
    return []
  }
}

/**
 * 记住一个登录成功（或刚注册）的账号
 */
export const rememberAccount = (username: string): void => {
  const name = String(username || '').trim()
  if (!name) return
  const next = [name, ...getKnownAccounts().filter((u) => u !== name)].slice(0, 10)
  try {
    localStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(next))
  } catch (error) {
    console.error('保存已有账号失败:', error)
  }
}

/**
 * 获取存储的用户信息
 */
export const getStoredUserProfile = (): UserProfile | null => {
  try {
    const userStr = localStorage.getItem(USER_PROFILE_KEY)
    return userStr ? JSON.parse(userStr) : null
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return null
  }
}

/**
 * 存储用户信息
 */
export const setStoredUserProfile = (user: UserProfile): void => {
  try {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(user))
  } catch (error) {
    console.error('保存用户信息失败:', error)
  }
}

/**
 * 删除存储的用户信息
 */
export const removeStoredUserProfile = (): void => {
  localStorage.removeItem(USER_PROFILE_KEY)
}

/**
 * 获取某个用户的自定义头像（base64 图片）。owner 为该用户的唯一标识（用户 ID）
 */
export const getStoredCustomAvatar = (owner: string): string => {
  const key = avatarOwnerKey(owner)
  if (!key) return ''
  const value = localStorage.getItem(CUSTOM_AVATAR_PREFIX + key)
  if (value) return value
  // 旧版只有一个全局头像：首次读取时归到当前用户名下，保证老数据不丢
  const legacy = localStorage.getItem(LEGACY_CUSTOM_AVATAR_KEY)
  if (legacy) {
    try {
      localStorage.setItem(CUSTOM_AVATAR_PREFIX + key, legacy)
      localStorage.removeItem(LEGACY_CUSTOM_AVATAR_KEY)
    } catch (error) {
      console.error('迁移自定义头像失败:', error)
    }
    return legacy
  }
  return ''
}

/**
 * 保存某个用户的自定义头像（按用户隔离，互不影响）
 */
export const setStoredCustomAvatar = (owner: string, avatar: string): void => {
  const key = avatarOwnerKey(owner)
  if (!key) return
  try {
    localStorage.setItem(CUSTOM_AVATAR_PREFIX + key, avatar)
  } catch (error) {
    console.error('保存自定义头像失败:', error)
    throw error
  }
}

/**
 * 删除某个用户的自定义头像
 */
export const removeStoredCustomAvatar = (owner: string): void => {
  const key = avatarOwnerKey(owner)
  if (!key) return
  localStorage.removeItem(CUSTOM_AVATAR_PREFIX + key)
}
