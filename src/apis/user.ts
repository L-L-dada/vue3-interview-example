import request from '@/utils/request'
import type { ServiceResponse } from './common'

// 注册/登录参数
export interface RegisterData {
  username: string
  password: string
}

// 登录接口核心数据
export interface LoginResponse {
  token: string
  currentAuthority: string
  status: string
  type: string
}

// 登录接口返回
export interface ServiceLoginResponse {
  code: number
  message: string
  data: LoginResponse // 注意：data 嵌套 LoginResponse
}

// 用户资料
export interface UserProfile {
  id: string
  username: string
  name: string | null
  avatar: string
  createdAt: string
  updatedAt: string
}

// 注册接口
export const registerAPI = (data: RegisterData) => {
  return request.post('/h5/user/register', data)
}

// 用户登录接口
export const loginAPI = (data: RegisterData): Promise<ServiceLoginResponse> => {
  return request.post('/h5/user/login', data)
}

// 获取用户信息
export const getUserProfileAPI = (): Promise<ServiceResponse<UserProfile>> => {
  return request.get('/h5/user/currentUser')
}

// 退出登录接口
export const logoutAPI = () => {
  return request.get('/h5/user/logout')
}
