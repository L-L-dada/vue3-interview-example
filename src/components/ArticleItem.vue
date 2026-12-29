<script setup lang="ts">
import { computed } from 'vue'
import type { Article } from '@/apis/article'
import { resolveUserAvatar } from '@/utils/presetAvatars'

interface Props {
  item: Article
}

const props = defineProps<Props>()

// 作者头像：接口统一返回官方默认图标，这里按作者名随机分配一张固定的预设风景头像
const authorAvatar = computed(() => resolveUserAvatar(props.item.creator, props.item.avatar))
</script>

<template>
  <van-cell class="article-item" @click="$router.push(`/article/${item.id}`)">
    <template #title>
      <div class="head">
        <img :src="authorAvatar" alt="" />
        <div class="con">
          <p class="title van-ellipsis">{{ item.stem }}</p>
          <p class="other">{{ item.creator }} | {{ item.createdAt }}</p>
        </div>
      </div>
    </template>

    <template #label>
      <div class="body van-multi-ellipsis--l2" v-html="item.content"></div>
      <div class="foot">点赞 {{ item.likeCount }} | 浏览 {{ item.views }}</div>
    </template>
  </van-cell>
</template>

<style lang="scss" scoped>
.article-item {
  .head {
    display: flex;

    img {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      overflow: hidden;
    }

    .con {
      flex: 1;
      overflow: hidden;
      padding-left: 10px;

      p {
        margin: 0;
        line-height: 1.5;

        &.title {
          width: auto;
          max-width: 100%;
        }

        &.other {
          font-size: 10px;
          color: #9C8877;
        }
      }
    }
  }

  .body {
    font-size: 14px;
    color: #7A6250;
    line-height: 1.6;
    margin-top: 10px;
  }

  .foot {
    font-size: 12px;
    color: #9C8877;
    margin-top: 10px;
  }
}
</style>
