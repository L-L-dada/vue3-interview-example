/* 封装axios用于发送请求 */
import axios, { type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios'
import { showFailToast } from 'vant'
import { getStoredToken, removeStoredToken, removeStoredUserProfile } from './storage'
import router from '@/router'
import { useUserStore } from '@/stores/user'

// 创建一个新的axios实例
const request: AxiosInstance = axios.create({
  baseURL: 'https://interview-api-t.itheima.net/',
  timeout: 20000
})

// 添加请求拦截器
request.interceptors.request.use(function (config: InternalAxiosRequestConfig) {
  // 在发送请求之前做些什么
  const token = getStoredToken()
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, function (error) {
  // 对请求错误做些什么
  return Promise.reject(error)
})

// 防止多个并发请求同时 401 时重复弹提示 / 反复跳转
let handling401 = false

// 添加响应拦截器
request.interceptors.response.use(function (response: AxiosResponse) {
  // 对响应数据做点什么
  return response.data
}, function (error) {
  // 对响应错误做点什么
  if (error.response) {
    // 401 未授权，删除token与用户资料，跳转到登录页
    if (error.response.status === 401) {
      if (handling401) return Promise.reject(error)
      handling401 = true
      setTimeout(() => { handling401 = false }, 1200)
      // 同步清掉 Pinia 中的 token / 用户资料 / 文章列表，并移除本地存储，避免内存里还留着“已登录”状态
      try {
        useUserStore().clearUserProfile()
      } catch (e) {
        // Pinia 尚未激活等极端场景下兜底
        removeStoredToken()
        removeStoredUserProfile()
      }
      if (router.currentRoute.value.path !== '/login') {
        router.push('/login')
      }
      // 后端同一账号只保留最新一次登录：别处登录后旧 token 立即失效
      showFailToast('登录已失效，请重新登录')
    } else {
      // 有错误响应, 提示错误提示
      showFailToast(error.response.data.message)
    }
  }
  return Promise.reject(error)
})

export default request
