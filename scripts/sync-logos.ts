// Fetches compact metadata and the MIT license from vnlogos on jsDelivr into src/data/logos/.
// Run with: node scripts/sync-logos.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const VNLOGOS_VERSION = '0.15.0'
const CDN = `https://cdn.jsdelivr.net/npm/vnlogos@${VNLOGOS_VERSION}`
const ROOT = fileURLToPath(new URL('../', import.meta.url))
const DIR = join(ROOT, 'src/data/logos')

interface RawAsset {
  file: string
  format: string
}
interface RawBrand {
  id: string
  name: string
  aliases?: string[]
  category?: string
  background?: string
  foreground?: string
  logo: RawAsset
}
interface RawBank {
  id: string
  name: string
  fullName?: string
  aliases?: string[]
  bin?: string
  color?: string
  logos: Record<string, RawAsset>
}
interface RawTech {
  id: string
  name: string
  aliases?: string[]
  categories?: string[]
  hex?: string
  logos: Record<string, RawAsset>
}
interface RawFlag {
  id: string
  code: string
  name: string
  names?: { vi?: string }
  group?: string
  alpha3?: string
  emoji?: string
  logos: Record<string, RawAsset>
}
interface RawMeta {
  version: string
  brands: RawBrand[]
  banks: RawBank[]
  techCategories: { slug: string; name: string }[]
  tech: RawTech[]
  flags: RawFlag[]
}

const filesOf = (logos: Record<string, RawAsset>) =>
  Object.fromEntries(Object.entries(logos).map(([k, v]) => [k, v.file]))

async function main() {
  const [metaRes, licenseRes] = await Promise.all([fetch(`${CDN}/dist/meta.json`), fetch(`${CDN}/LICENSE`)])
  if (!metaRes.ok) throw Error(`Failed to fetch meta.json: ${metaRes.status}`)
  if (!licenseRes.ok) throw Error(`Failed to fetch LICENSE: ${licenseRes.status}`)
  const meta = (await metaRes.json()) as RawMeta
  const license = (await licenseRes.text()).trim() + '\n'

  mkdirSync(DIR, { recursive: true })

  const brands = meta.brands.map((b) => ({
    id: b.id,
    name: b.name,
    ...(b.aliases?.length ? { aliases: b.aliases } : {}),
    category: b.category || 'Khác',
    ...(b.background ? { bg: b.background } : {}),
    file: b.logo.file,
  }))

  const banks = meta.banks.map((b) => ({
    id: b.id,
    name: b.name,
    fullName: b.fullName || b.name,
    ...(b.aliases?.length ? { aliases: b.aliases } : {}),
    ...(b.bin ? { bin: b.bin } : {}),
    ...(b.color ? { color: b.color } : {}),
    files: filesOf(b.logos),
  }))

  const tech = meta.tech.map((t) => ({
    id: t.id,
    name: t.name,
    ...(t.aliases?.length ? { aliases: t.aliases } : {}),
    categories: t.categories ?? [],
    ...(t.hex ? { hex: t.hex } : {}),
    files: filesOf(t.logos),
  }))

  const flags = meta.flags.map((f) => ({
    id: f.id,
    code: f.code,
    name: f.name,
    vi: f.names?.vi || f.name,
    group: f.group || 'regions',
    ...(f.alpha3 ? { alpha3: f.alpha3 } : {}),
    ...(f.emoji ? { emoji: f.emoji } : {}),
    files: filesOf(f.logos),
  }))

  const summary = {
    version: meta.version,
    counts: {
      brands: brands.length,
      banks: banks.length,
      dev: tech.length,
      flags: flags.length,
      total: brands.length + banks.length + tech.length + flags.length,
    },
    techCategories: meta.techCategories,
  }

  writeFileSync(join(DIR, 'meta.json'), JSON.stringify(summary, null, 2) + '\n')
  writeFileSync(join(DIR, 'brands.json'), JSON.stringify(brands) + '\n')
  writeFileSync(join(DIR, 'banks.json'), JSON.stringify(banks) + '\n')
  writeFileSync(join(DIR, 'dev.json'), JSON.stringify(tech) + '\n')
  writeFileSync(join(DIR, 'flags.json'), JSON.stringify(flags) + '\n')
  writeFileSync(join(ROOT, 'src/data/logos.LICENSE'), license)

  console.log(`Synced vnlogos@${meta.version}:`, summary.counts)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) void main()
