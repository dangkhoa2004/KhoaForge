'use client'
import { useRouter } from 'next/navigation'
import { useGuest } from '../lib/account/account'
import { rememberPage } from '../lib/account/return'
import { notify, toast } from '../lib/feedback'
import type { Card } from '../lib/types'
import { save, useUserData } from '../lib/user-data'
import { Icon } from './icon'

export function Reactions({ item: { id, name, likes } }: { item: Pick<Card, 'id' | 'name' | 'likes'> }) {
  const router = useRouter()
  const guest = useGuest()
  const user = useUserData()
  const liked = !guest && user.likes.includes(id)
  const saved = !guest && user.saves.includes(id)
  const count = likes + Number(liked)
  function toggle(key: 'likes' | 'saves', on: boolean) {
    if (!guest) return save(key, on ? [...user[key], id] : user[key].filter((x) => x !== id))
    toast(`Đăng nhập để ${key === 'likes' ? 'thích' : 'lưu'} mẫu`)
    rememberPage()
    router.push('/login/')
    return false
  }
  return (
    <div className="flex items-center reactions" data-id={id}>
      <button
        type="button"
        className="ib"
        data-do="like"
        aria-label={`Thích ${name}, ${count} lượt thích`}
        aria-pressed={liked}
        onClick={() => toggle('likes', !liked) && toast(liked ? 'Đã bỏ thích' : 'Đã thích ' + name)}
      >
        <Icon name="heart" size={16} lively /> {count}
      </button>
      <button
        type="button"
        className="ib"
        data-do="save"
        aria-label={`Lưu ${name}`}
        aria-pressed={saved}
        onClick={() => toggle('saves', !saved) && notify((saved ? 'Đã bỏ lưu ' : 'Đã lưu ') + name)}
      >
        <Icon name="bookmark" size={17} lively />
      </button>
    </div>
  )
}
