import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Layout from '../views/Layout.vue'
import { getStoredToken } from '@/utils/storage'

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
      title: '用户登录'
    }
  },
  {
    path: '/register',
    component: RegisterView,
    meta: {
      title: '用户注册'
    }
  },
  // 兼容课程 / 静态托管示例中的首页地址（如 https://xxx.atomgit.net/interview-ai/#/home）
  {
    path: '/home',
    redirect: '/article'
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
    redirect: '/article', // 重定向
    meta: {
      title: '面经'
    },
    children: [
      {
        path: 'article',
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
  // 设置页面标题
  if (to.meta.title) {
    document.title = `面经 | ${to.meta.title}`
  }

  const token = getStoredToken()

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
