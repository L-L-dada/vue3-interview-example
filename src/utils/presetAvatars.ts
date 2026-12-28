// 预设头像库：由 image/ 下的 20 张竖版风景图裁剪压缩而来（public/avatars/avatar-01.jpg ~ avatar-20.jpg）
// 使用相对路径，hash 路由下依然能正确解析到当前部署目录（dev 与 GitHub Pages 子路径通用）
export interface PresetAvatar {
  id: string
  src: string
}

export const PRESET_AVATARS: PresetAvatar[] = Array.from({ length: 20 }, (_, index) => {
  const n = String(index + 1).padStart(2, '0')
  return {
    id: n,
    src: `./avatars/avatar-${n}.jpg`
  }
})
