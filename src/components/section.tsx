import type { ReactNode } from 'react'
import { Icon, type UiIcon } from './icon'
import { Link } from './link'
import { Words } from './words'

export function Intro({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="intro">
      <h1 className="display">
        <Words>{title}</Words>
      </h1>
      {children && <p className="text-ink2 mt-3">{children}</p>}
    </div>
  )
}
export function Section({ title, icon, href, children }: { title: string; icon: UiIcon; href?: string; children: ReactNode }) {
  return (
    <section className="shelf reveal step">
      <div className="section-top">
        <h2>
          <Icon name={icon} size={25} />
          <Words>{title}</Words>
        </h2>
        {href && (
          <Link href={href}>
            Xem tất cả <Icon name="arrow" size={17} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
export function Faq({ question, open, children }: { question: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="faq border-b border-line" open={open}>
      <summary className="flex items-center justify-between gap-4 py-5 font-medium">
        {question}
        <span className="plus">
          <Icon name="plus" />
        </span>
      </summary>
      <p className="text-ink2 leading-relaxed pb-5">{children}</p>
    </details>
  )
}
