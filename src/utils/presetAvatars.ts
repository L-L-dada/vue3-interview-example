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

// 简单稳定的字符串哈希：同一个用户名每次都会落到同一张预设头像
const hashString = (value: string): number => {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

// 按用户名分配一张固定的随机预设头像（“随机改几个”，但同一人始终一致）
export const presetAvatarFor = (name?: string): string => {
  const seed = (name || '').trim() || '匿名用户'
  return PRESET_AVATARS[hashString(seed) % PRESET_AVATARS.length]!.src
}

// 判断接口头像是否只是官方默认的橙色图标（这种头像所有用户一样，统一换成分发的预设头像）
const isOfficialDefaultAvatar = (avatar: string): boolean => {
  if (!avatar) return true
  return /heimaQuestionMiniapp|%E5%AE%98%E6%96%B9%E9%BB%98%E8%AE%A4%E5%A4%B4%E5%83%8F|^data:image\/svg\+xml/i.test(
    avatar
  )
}

// 用户头像解析：用户自己设置/上传的头像优先，其次按用户名分发的预设风景头像
export const resolveUserAvatar = (name?: string, avatar?: string): string => {
  if (avatar && !isOfficialDefaultAvatar(avatar)) return avatar
  return presetAvatarFor(name)
}
