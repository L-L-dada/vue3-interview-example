<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
import BackButton from '@/components/BackButton.vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const goHome = () => router.push('/article')

const features = [
  { icon: 'notes-o', title: '精选面经', desc: '推荐按权重 / 最新按时间，汇集一线大厂前端面经' },
  { icon: 'like-o', title: '点赞收藏', desc: '一键收藏喜欢的内容，随时回看复习' },
  { icon: 'comment-o', title: '评论交流', desc: '在文章下方留下你的思路与经验' },
  { icon: 'user-o', title: '个性头像', desc: '支持自定义头像，打造专属个人主页' }
]
</script>

<template>
  <div class="subpage about-view">
    <van-nav-bar title="关于我们" fixed>
      <template #right>
        <BrandLogo />
      </template>
      <template #left>
        <BackButton />
      </template>
    </van-nav-bar>

    <!-- 品牌头部（点击返回首页） -->
    <div class="about-head" role="button" tabindex="0" @click="goHome" @keyup.enter="goHome">
      <div class="logo">面经</div>
      <h2>面经</h2>
      <p class="version">Version 1.0.0</p>
      <p class="slogan">真实面经分享社区 · 一线大厂前端面试经历</p>
    </div>

    <!-- 产品简介 -->
    <div class="card">
      <p>
        「面经」是一个开放的面经分享社区，内容来自大家发布的真实面试经历：推荐（按权重排序）里
        主要是字节跳动、阿里、腾讯、百度、京东等一线厂的前端校招、社招、实习面经，也夹杂少量
        社区测试内容。支持按推荐 / 最新浏览、点赞、收藏与评论交流，帮你在面试前看看别人被问了
        什么、怎么答的，少走弯路。
      </p>
    </div>

    <!-- 基本信息 -->
    <van-cell-group inset class="info-list">
      <van-cell title="产品名称" value="面经 H5" />
      <van-cell title="当前版本" value="1.0.0" />
      <van-cell title="技术栈" value="Vue3 + Vite + Pinia + Vant" />
      <van-cell title="联系邮箱" value="support@mianjing.cn" />
      <van-cell title="服务时间" value="工作日 9:00 - 18:00" />
    </van-cell-group>

    <!-- 功能亮点 -->
    <div class="card features">
      <div class="f-title">我们提供</div>
      <div v-for="item in features" :key="item.title" class="feature-item">
        <span class="f-icon"><van-icon :name="item.icon" /></span>
        <div class="f-text">
          <b>{{ item.title }}</b>
          <span>{{ item.desc }}</span>
        </div>
      </div>
    </div>

    <p class="copyright">© 2026 面经 · All Rights Reserved</p>
  </div>
</template>

<style lang="scss" scoped>
.subpage {
  min-height: 100vh;
  box-sizing: border-box;
  margin-top: 44px;
  padding: 0 0 30px;
  background: #f5eddc;
}

.about-head {
  padding: 26px 16px 34px;
  text-align: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  color: #fff;
  background: linear-gradient(150deg, #c9a06b 0%, #9c6b3f 65%, #7a4e28 100%);
  border-radius: 0 0 24px 24px;

  .logo {
    width: 60px;
    height: 60px;
    margin: 0 auto 12px;
    line-height: 60px;
    border-radius: 18px;
    background: #fff;
    color: #9c6b3f;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 2px;
    box-shadow: 0 6px 16px rgba(90, 56, 24, 0.22);
  }

  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 2px;
  }

  .version {
    margin: 6px 0 0;
    font-size: 12px;
    opacity: 0.86;
  }

  .slogan {
    margin: 4px 0 0;
    font-size: 12px;
    opacity: 0.92;
  }
}

.card {
  margin: 14px 12px 0;
  padding: 15px 16px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(74, 51, 28, 0.04);

  p {
    margin: 0;
    font-size: 13px;
    line-height: 1.8;
    color: #6B5240;
  }

  .f-title {
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 700;
    color: #3e2c1c;
  }

  .feature-item {
    display: flex;
    align-items: center;
    padding: 8px 0;

    .f-icon {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #f3e7d2;
      color: #9c6b3f;
      font-size: 18px;
    }

    .f-text {
      display: flex;
      flex-direction: column;
      padding-left: 12px;

      b {
        font-size: 13px;
        font-weight: 600;
        color: #4A3524;
        line-height: 1.5;
      }

      span {
        margin-top: 2px;
        font-size: 11px;
        color: #a89684;
        line-height: 1.5;
      }
    }
  }
}

.info-list {
  margin-top: 14px;
  border-radius: 14px;
  overflow: hidden;

  :deep(.van-cell__value) {
    color: #7A6250;
    font-size: 12px;
  }
}

.copyright {
  margin: 22px 0 0;
  font-size: 11px;
  color: #c0b09e;
  text-align: center;
}
</style>
