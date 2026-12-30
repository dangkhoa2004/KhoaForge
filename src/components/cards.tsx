'use client'
import { bundle } from '../lib/document'
import { copy } from '../lib/feedback'
import { findItem, loadLibrary } from '../lib/library'
import { itemPath } from '../lib/routes'
import type { Card } from '../lib/types'
import { Button } from './button'
import { Icon } from './icon'
import { Link } from './link'
import { Reactions } from './reactions'
import { Stage } from './stage'

async function copyCode(id: string) {
  await loadLibrary()
  const item = findItem(id)
  if (item) await copy(bundle(item)['Full Code'])
}
function Tile({ item }: { item: Card }) {
  const href = itemPath(item)
  return (
    <article className="tile min-w-0">
      <Stage id={item.id} />
      <div className="flex items-center justify-between mt-3 gap-1">
        <Link className="truncate font-medium hover:text-tone" href={href}>
          {item.name}
        </Link>
        <div className="flex items-center shrink-0">
          <Reactions item={item} />
          <Link href={href} className="ib" aria-label={'Mở ' + item.name} title="Mở chi tiết">
            <Icon name="expand" size={16} lively />
          </Link>
        </div>
      </div>
      <p className="text-ink2 text-[13px] truncate">
        {item.category} · {item.author}
      </p>
      {item.template && (
        <>
          <p className="text-ink2 mt-2 text-sm">{item.description}</p>
          <div className="flex gap-2 mt-3">
            <Link href={href} className="chip">
              Open Preview
            </Link>
            <Button className="chip pill-quiet" icon="copy" onClick={() => copyCode(item.id)}>
              Copy Code
            </Button>
          </div>
        </>
      )}
    </article>
  )
}
export function Cards({ items }: { items: Card[] }) {
  if (!items.length) return <p className="box text-center text-ink2">Không có mẫu phù hợp.</p>
  return (
    <div className="cards">
      {items.map((item) => (
        <Tile key={item.id} item={item} />
      ))}
    </div>
  )
}
