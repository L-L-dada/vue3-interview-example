import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Layout from '../views/Layout.vue'
import { getStorageToken } from '@/utils/storage'

const LoginView = () => import('../views/LoginView.vue')
const RegisterView = () => import('../views/RegisterView.vue')
const ArticleView = () => import('../views/ArticleView.vue')
const ShareView = () => import('../views/ShareView.vue')
const FeedbackView = () => import('../views/FeedbackView.vue')
const AboutView = () => import('../views/AboutView.vue')
const NoticeView = () => import('../views/NoticeView.vue')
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
  // 兼容旧地址：/article 统一跳转到课件首页 /home
  {
    path: '/article',
    redirect: '/home'
  },
  // 文章列表路由
  {
    path: '/article/:id',
    component: ArticleView,
    meta: {
      title: '文章详情'
    }
  },
  // 我的页面二级页面
  {
    path: '/share',
    component: ShareView,
    meta: {
      title: '推荐分享'
    }
  },
  {
    path: '/feedback',
    component: FeedbackView,
    meta: {
      title: '意见反馈'
    }
  },
  {
    path: '/about',
    component: AboutView,
    meta: {
      title: '关于我们'
    }
  },
  {
    path: '/notice',
    component: NoticeView,
    meta: {
      title: '收到的评论'
    }
  },
  // 使用布局的路由
  {
    path: '/',
    component: Layout,
    redirect: '/home', // 重定向到首页
    meta: {
      title: '面经'
    },
    children: [
      {
        path: 'home',
        component: HomeView,
        meta: {
          title: '首页'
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
        path: 'collect',
        component: CollectView,
        meta: {
          title: '收藏'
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

// 全局前置守卫 - 新写法（Vue Router 4）
// 全局前置守卫：
// 1. 所有的路由一旦被匹配到，在真正渲染解析之前，都会先经过全局前置守卫
// 2. 只有全局前置守卫放行，才能看到真正的页面
//
// 任何路由，被解析访问前，都会先执行这个回调
// to: 你往哪里去，到哪去的路由信息对象
// 返回 true 或 undefined: 允许导航
// 返回 false: 阻止导航
// 返回字符串路径: 重定向到该路径
router.beforeEach((to) => {
  // 如有路由中有标题信息
  if (to.meta.title) {
    // 设置页面标题为：标题名称 | 网站名称
    document.title = to.meta.title + ' | 面经'
  }
  // 路由鉴权
  const token = getStorageToken()
  // 是否有 token
  if (token) {
    return true // 有 token 放行跳转到 to.path
  } else {
    // 判断是否为白名单
    if (whiteList.includes(to.path)) {
      return true // 白名单也放行
    } else {
      return '/login' // 重定向到登录页
    }
  }
})

export default router
