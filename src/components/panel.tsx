import type { ReactNode } from 'react'
import { Icon, type UiIcon } from './icon'

export function Panel({ id, icon, title, text, children }: { id: string; icon: UiIcon; title: string; text: string; children: ReactNode }) {
  return (
    <section className="box" id={id}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon name={icon} size={20} />
        {title}
      </h2>
      <p className="text-sm text-ink2 mt-1 mb-5">{text}</p>
      {children}
    </section>
  )
}
// One setting: what it is on the left, how to change it on the right.
export function Row({ title, text, children }: { title: string; text: ReactNode; children?: ReactNode }) {
  return (
    <div className="row">
      <div className="min-w-0">
        <b className="font-medium">{title}</b>
        <p className="text-sm text-ink2">{text}</p>
      </div>
      {children}
    </div>
  )
}
