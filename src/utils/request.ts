/* 封装axios用于发送请求 */
import axios, { type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios'
import { showFailToast } from 'vant'
import { getStorageToken, removeStorageToken } from './storage'
import router from '@/router'

// 创建一个新的axios实例
const request: AxiosInstance = axios.create({
  baseURL: 'https://interview-api-t.itheima.net/',
  timeout: 20000,
})

// 添加请求拦截器
request.interceptors.request.use(
  function (config: InternalAxiosRequestConfig) {
    // 从本地存储中获取 token
    const token = getStorageToken()
    // 如果 token 存在，统一添加到请求头
    if (token && config.headers) {
      // ⚠️ 注意：Bearer 后面的空格不能删除
      config.headers.Authorization = 'Bearer ' + token
    }
    // 在发送请求之前做些什么
    return config
  },
  function (error) {
    // 对请求错误做些什么
    return Promise.reject(error)
  },
)

// 添加响应拦截器
request.interceptors.response.use(
  function (response: AxiosResponse) {
    // 对响应数据做点什么
    return response.data
  },
  function (error) {
    // 对响应错误做点什么
    if (error.response) {
      // 401 状态码，说明 token 失效
      if (error.response.status === 401) {
        // 清除 token
        removeStorageToken()
        // 跳转到登录页
        router.push('/login')
        // 提示错误提示
        showFailToast('登录过期，请重新登录')
      } else {
        // 提示错误提示
        showFailToast(error.response.data.message)
      }
    }
    return Promise.reject(error)
  },
)

export default request
