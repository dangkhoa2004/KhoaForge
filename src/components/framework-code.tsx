'use client'
import { useEffect, useState } from 'react'
import { SITE } from '../generator/catalog/versions'
import type { ItemCode } from '../generator/core/item'
import type { FrameworkId, Language } from '../generator/types'
import { saveFile } from '../lib/backup'
import { copy, toast } from '../lib/feedback'
import { Button } from './button'
import { Bone } from './skeleton'

export type ItemFramework = Exclude<FrameworkId, 'html'>
export const FRAMEWORK_TABS: [id: ItemFramework | null, name: string][] = [
  [null, 'Bản gốc'],
  ['react-vite', 'React'],
  ['nextjs', 'Next.js'],
  ['vue-vite', 'Vue'],
  ['nuxt', 'Nuxt'],
  ['svelte-vite', 'Svelte'],
  ['sveltekit', 'SvelteKit'],
  ['angular', 'Angular'],
  ['astro', 'Astro'],
  ['blazor', 'Blazor'],
  ['vaadin', 'Vaadin'],
  ['flutter-web', 'Flutter Web'],
]
const NOTES: Record<string, string> = {
  namespace: 'Đổi namespace Site.Library thành namespace của dự án bạn.',
  package: 'Đổi package site.library thành package của dự án bạn, ở cả tệp Java lẫn thư mục resources.',
  pubWeb: 'Dự án cần gói web: chạy flutter pub add web.',
}
const importItem = () => import('../generator/core/item')
// The code of one design for a project that exists already.
export function FrameworkCode({ id, framework }: { id: string; framework: ItemFramework }) {
  const [language, setLanguage] = useState<Language>('typescript')
  const [code, setCode] = useState<ItemCode | null>(null)
  const [path, setPath] = useState('')
  useEffect(() => {
    let current = true
    importItem()
      .then(({ generateItem }) => generateItem(id, framework, language))
      .then(
        (next) => {
          if (!current) return
          setCode(next)
          setPath((old) => (next.files.some((file) => file.path === old) ? old : next.main))
        },
        (error) => {
          console.error(error)
          if (current) toast('Không tạo được code cho framework này')
        },
      )
    return () => {
      current = false
    }
  }, [id, framework, language])
  if (!code)
    return (
      <div className="mt-4" role="status">
        <Bone className="h-80" />
        <span className="sr-only">Đang tạo code</span>
      </div>
    )
  const file = code.files.find((f) => f.path === path) ?? code.files[0]
  const command = `npx shadcn@latest add ${SITE}r/${id}.json`
  const both = !['angular', 'blazor', 'vaadin', 'flutter-web'].includes(framework)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 mt-4" id="framework-code">
      {(framework === 'react-vite' || framework === 'nextjs') && (
        <div>
          <div className="toolbar">
            <h3 className="font-medium text-sm">Cài bằng một lệnh</h3>
            <Button icon="copy" className="chip" data-do="copy-command" onClick={() => copy(command, 'Đã sao chép lệnh')}>
              Copy
            </Button>
          </div>
          <pre className="mt-2" tabIndex={0}>
            <code>{command}</code>
          </pre>
          <p className="text-ink2 text-sm mt-2">Dự án cần có components.json của shadcn và dùng TypeScript. Tệp được chép vào components/khoaforge.</p>
        </div>
      )}
      <div>
        <div className="toolbar">
          <h3 className="font-medium text-sm">Cách dùng</h3>
          <Button icon="copy" className="chip" data-do="copy-usage" onClick={() => copy(code.usage, 'Đã sao chép')}>
            Copy
          </Button>
        </div>
        <pre className="mt-2" tabIndex={0}>
          <code>{code.usage}</code>
        </pre>
        {code.notes.map((note) => (
          <p className="text-ink2 text-sm mt-2" key={note}>
            {NOTES[note]}
          </p>
        ))}
      </div>
      <div className="min-w-0">
        <div className="toolbar">
          <h3 className="font-medium text-sm">{code.files.length} tệp</h3>
          <div className="flex flex-wrap gap-1">
            {both && (
              <Button className="chip" data-do="language" aria-pressed={language === 'javascript'} onClick={() => setLanguage(language === 'typescript' ? 'javascript' : 'typescript')}>
                JavaScript
              </Button>
            )}
            <Button icon="download" className="chip" data-do="zip" onClick={() => importItem().then(({ zipItem }) => saveFile(zipItem(id, code), `${id}-${framework}.zip`))}>
              ZIP
            </Button>
            <Button icon="copy" className="chip" data-do="copy-file" onClick={() => copy(file.content, 'Đã sao chép ' + file.path.split('/').at(-1))}>
              Copy
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 my-3" role="group" aria-label="Tệp">
          {code.files.map((f) => (
            <Button className="chip" data-file={f.path} title={f.path} aria-pressed={f === file} key={f.path} onClick={() => setPath(f.path)}>
              {f.path.split('/').at(-1)}
            </Button>
          ))}
        </div>
        <p className="text-ink2 text-sm mb-2 break-all">{file.path}</p>
        <pre tabIndex={0}>
          <code>{file.content}</code>
        </pre>
      </div>
    </div>
  )
}
