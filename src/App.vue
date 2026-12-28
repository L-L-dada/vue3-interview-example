<script setup lang="ts"></script>

<template>
  <router-view />
</template>

<style>
/* 全局主题：米黄 + 棕色。:root:root 提高优先级，确保覆盖 Vant 的 :root 变量 */
:root:root {
  /* 主棕 / 深棕 / 浅棕 */
  --mc-brand: #9c6b3f;
  --mc-brand-dark: #7a4e28;
  --mc-brand-light: #c9a06b;
  --mc-brand-mid: #b98a5a;
  /* 米黄系 */
  --mc-cream: #f5eddc;
  --mc-cream-soft: #fbf6ea;
  --mc-cream-deep: #f3e7d2;
  /* 棕色文字 */
  --mc-ink: #3e2c1c;
  --mc-ink-2: #4a3524;
  --mc-muted: #6b5240;
  --mc-muted-2: #7a6250;
  --mc-muted-3: #9c8877;
  --mc-line: #efe3d0;

  /* Vant 主题变量 */
  --van-primary-color: #9c6b3f;
  --van-background: #f5eddc;
  --van-background-2: #fffdf8;
  --van-text-color: #3e2c1c;
  --van-text-color-2: #7a6250;
  --van-text-color-3: #9c8877;
  --van-border-color: #efe3d0;
  --van-active-color: #f1e6d2;
  --van-nav-bar-background: #fffdf8;
  --van-nav-bar-title-text-color: #3e2c1c;
  --van-tabbar-background: #fffdf8;
  --van-tabbar-item-text-color: #9c8877;
  --van-cell-background: #fffdf8;
  --van-button-default-background: #fffdf8;
  --van-button-default-border-color: #e2d2bc;
  --van-dialog-background: #fffdf8;
}

html,
body {
  background: #f5eddc;
  color: #3e2c1c;
}
</style>
