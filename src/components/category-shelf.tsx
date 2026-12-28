'use client'
import { useState } from 'react'
import { categoryPath } from '../lib/routes'
import { Link } from './link'

type Group = [name: string, categories: { name: string; amount: number }[]]
export function CategoryShelf({ groups }: { groups: Group[] }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="box groups">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Nhóm">
        {groups.map(([name], i) => (
          <button type="button" className="chip" aria-pressed={i === open} key={name} onClick={() => setOpen(i)}>
            {name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-line">
        {groups[open][1].map(({ name, amount }) => (
          <Link className="chip" href={categoryPath(name)} key={name}>
            {name}
            <span className="text-ink2">{amount}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
