import banks from '../../data/logos/banks.json' with { type: 'json' }
import brands from '../../data/logos/brands.json' with { type: 'json' }
import dev from '../../data/logos/dev.json' with { type: 'json' }
import flags from '../../data/logos/flags.json' with { type: 'json' }
import {
  DEV_CATEGORIES,
  FLAG_GROUPS,
  logoURL,
  pickVariant,
  type BankLogo,
  type BrandLogo,
  type DevLogo,
  type FlagLogo,
  type LogoTab,
} from '../../lib/logos.ts'
import { norm } from '../../lib/text.ts'
import type { PlanLogo } from '../types.ts'

const devCategoryName = new Map(DEV_CATEGORIES.map((c) => [c.slug, c.name]))

export interface LogoCatalogEntry extends PlanLogo {
  search: string
  groups: string[]
}

const brandEntries: LogoCatalogEntry[] = (brands as BrandLogo[]).map((b) => ({
  key: `brands:${b.id}`,
  tab: 'brands',
  id: b.id,
  name: b.name,
  subtitle: b.category,
  category: b.category,
  url: logoURL(b.file),
  file: b.file,
  ...(b.bg ? { bg: b.bg } : {}),
  groups: [b.category],
  search: norm(`${b.name} ${b.id} ${b.category} ${(b.aliases ?? []).join(' ')}`),
}))

const bankEntries: LogoCatalogEntry[] = (banks as BankLogo[]).map((b) => {
  const [, file] = pickVariant(b.files, 'color')
  return {
    key: `banks:${b.id}`,
    tab: 'banks',
    id: b.id,
    name: b.name,
    subtitle: b.bin ? `BIN ${b.bin}` : b.fullName,
    category: 'Ngân hàng',
    url: logoURL(file),
    file,
    ...(b.bin ? { bin: b.bin } : {}),
    groups: [],
    search: norm(`${b.name} ${b.fullName} ${b.id} ${b.bin ?? ''} ${(b.aliases ?? []).join(' ')}`),
  }
})

const devEntries: LogoCatalogEntry[] = (dev as DevLogo[]).map((t) => {
  const [, file] = pickVariant(t.files, 'icon')
  const first = t.categories[0] ?? ''
  return {
    key: `dev:${t.id}`,
    tab: 'dev',
    id: t.id,
    name: t.name,
    subtitle: devCategoryName.get(first) ?? first,
    category: first,
    url: logoURL(file),
    file,
    groups: t.categories,
    search: norm(`${t.name} ${t.id} ${t.categories.join(' ')} ${(t.aliases ?? []).join(' ')}`),
  }
})

const flagEntries: LogoCatalogEntry[] = (flags as FlagLogo[]).map((f) => {
  const [, file] = pickVariant(f.files, 'icon')
  return {
    key: `flags:${f.id}`,
    tab: 'flags',
    id: f.id,
    name: f.vi,
    subtitle: f.vi === f.name ? f.code.toUpperCase() : `${f.name} · ${f.code.toUpperCase()}`,
    category: FLAG_GROUPS[f.group] ?? f.group,
    url: logoURL(file),
    file,
    ...(f.emoji ? { emoji: f.emoji } : {}),
    groups: [f.group],
    search: norm(`${f.vi} ${f.name} ${f.code} ${f.alpha3 ?? ''}`),
  }
})

export const LOGOS_BY_TAB: Record<LogoTab, LogoCatalogEntry[]> = {
  brands: brandEntries,
  banks: bankEntries,
  dev: devEntries,
  flags: flagEntries,
}

export const LOGOS: LogoCatalogEntry[] = [...brandEntries, ...bankEntries, ...devEntries, ...flagEntries]
export const LOGO_KEYS = LOGOS.map((l) => l.key)
export const logoOf = new Map<string, LogoCatalogEntry>(LOGOS.map((l) => [l.key, l]))

export function findLogos({ tab, query = '', group = '' }: { tab: LogoTab; query?: string; group?: string }) {
  const list = LOGOS_BY_TAB[tab]
  const q = norm(query)
  return list.filter((item) => {
    if (group && !item.groups.includes(group)) return false
    if (q && !item.search.includes(q)) return false
    return true
  })
}
