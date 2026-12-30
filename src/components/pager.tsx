'use client'
import { useRef, type ReactNode } from 'react'

export const PAGE_SIZE = 12
// The page in an address. The first one needs no mention.
export const readPage = (params: URLSearchParams) => Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1)
export const writePage = (page: number) => (page > 1 ? String(page) : '')
// An address can name a page that a shorter list does not have.
export function pageOf<T>(list: T[], wanted: number, size = PAGE_SIZE) {
  const pages = Math.ceil(list.length / size)
  const page = Math.min(wanted, pages || 1)
  return { page, pages, items: list.slice((page - 1) * size, page * size) }
}

interface PagerProps {
  page: number
  pages: number
  onPage: (page: number) => void
  disabled?: boolean
  id?: string
}
export function Pager({ page, pages, onPage, disabled, id }: PagerProps) {
  return (
    <div className="flex gap-2 items-center" role="group" aria-label="Trang" data-pager>
      <button type="button" className="chip" disabled={disabled || page === 1} onClick={() => onPage(page - 1)}>
        Trước
      </button>
      <span className="tabular-nums" id={id}>
        {pages > 0 && `${page} / ${pages}`}
      </span>
      <button type="button" className="chip" disabled={disabled || page >= pages} onClick={() => onPage(page + 1)}>
        Sau
      </button>
    </div>
  )
}

interface PagedProps extends PagerProps {
  // How many there are.
  status: ReactNode
  children: ReactNode
}
// A long list between two pagers. The lower one leads back to the start of the list.
export function Paged({ status, children, ...pager }: PagedProps) {
  const top = useRef<HTMLDivElement>(null)
  function next(page: number) {
    pager.onPage(page)
    top.current!.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 my-5 scroll-mt-24" ref={top}>
        {status}
        {pager.pages > 0 && <Pager {...pager} />}
      </div>
      {children}
      {pager.pages > 1 && (
        <div className="flex justify-center mt-8">
          <Pager {...pager} id={undefined} onPage={next} />
        </div>
      )}
    </>
  )
}
