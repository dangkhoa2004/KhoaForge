'use client'
import { spreadTheme } from '../lib/themes'
import type { SiteTheme } from '../lib/types'
import { useUserData } from '../lib/user-data'
import { Button } from './button'

export function ThemeCards({ themes, heading: Heading = 'h3' }: { themes: SiteTheme[]; heading?: 'h2' | 'h3' }) {
  const current = useUserData().prefs.theme
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {themes.map(({ id, name, description, colors }) => (
        <article className="box palette" key={id}>
          <div className="p-5 rounded-xl border border-line" style={{ background: colors.bg, color: colors.ink }}>
            <span className="text-3xl font-semibold">
              Aa<span style={{ color: colors.tone }}>.</span>
            </span>
            <div className="flex mt-4 gap-1">
              {Object.entries(colors).map(([key, color]) => (
                <span className="h-8 grow rounded-lg border border-line" title={color} style={{ background: color }} key={key} />
              ))}
            </div>
          </div>
          <Heading className="mt-4 font-medium">{name}</Heading>
          <p className="text-sm text-ink2 mt-1 mb-4">{description}</p>
          <Button
            className="chip"
            icon={current === id ? 'check' : undefined}
            data-do={'theme-' + id}
            aria-label={`${current === id ? 'Đang dùng' : 'Áp dụng'} ${name}`}
            onClick={(e) => spreadTheme(e.currentTarget, id)}
          >
            {current === id ? 'Đang dùng' : 'Áp dụng'}
          </Button>
        </article>
      ))}
    </div>
  )
}
export function ThemeShortcuts() {
  const auto = useUserData().prefs.theme === 'auto'
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <Button icon="desktop" data-do="theme-auto" onClick={(e) => spreadTheme(e.currentTarget, 'auto')}>
        {auto && '✓ '}Theo hệ thống
      </Button>
      <Button className="pill pill-quiet" icon="reset" data-do="theme-dark" onClick={(e) => spreadTheme(e.currentTarget, 'dark')}>
        Đặt lại
      </Button>
    </div>
  )
}
