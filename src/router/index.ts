import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Layout from '../views/Layout.vue'
import { getStorageToken } from '@/utils/storage'

const LoginView = () => import('../views/LoginView.vue')
const RegisterView = () => import('../views/RegisterView.vue')
const ArticleView = () => import('../views/ArticleView.vue')
const HomeView = () => import('@/views/tabbar/HomeView.vue')
const CollectView = () => import('@/views/tabbar/CollectView.vue')
const LikeView = () => import('@/views/tabbar/LikeView.vue')
const UserView = () => import('@/views/tabbar/UserView.vue')

// 路由配置类型
interface RouteMeta {
  title: string
}

declare module 'vue-router' {
  interface RouteMeta {
    title: string
  }
}

const routes: RouteRecordRaw[] = [
  // 无需布局的路由
  {
    path: '/login',
    component: LoginView,
    meta: {
      title: '登录'
    }
  },
  {
    path: '/register',
    component: RegisterView,
    meta: {
      title: '注册'
    }
  },
  {
    path: '/article/:id',
    component: ArticleView,
    meta: {
      title: '文章详情'
    }
  },
  // 使用布局的路由
  {
    path: '/',
    component: Layout,
    redirect: '/home', // 重定向到首页
    children: [
      {
        path: 'home',
        component: HomeView,
        meta: {
          title: '首页'
        }
      },
      {
        path: 'collect',
        component: CollectView,
        meta: {
          title: '收藏'
        }
      },
      {
        path: 'like',
        component: LikeView,
        meta: {
          title: '喜欢'
        }
      },
      {
        path: 'user',
        component: UserView,
        meta: {
          title: '我的'
        }
      },
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes
})

// 白名单列表，记录无需权限访问的所有页面
const whiteList: string[] = ['/login', '/register']

// 全局前置守卫
router.beforeEach((to) => {
  // 设置页面标题
  if (to.meta.title) {
    document.title = to.meta.title + ' | 面经'
  }

  const token = getStorageToken()

  // 如果有token，直接放行
  if (token) {
    return true
  }

  // 没有token的情况下
  // 访问白名单页面（无需授权的页面），允许访问
  if (whiteList.includes(to.path)) {
    return true
  }

  // 否则重定向到登录页面
  return '/login'
})

export default router
