'use client'
import { useRef, useState } from 'react'
import { generate } from '../lib/assistant'
import { bundle } from '../lib/document'
import { copy, toast } from '../lib/feedback'
import { loadLibrary } from '../lib/library'
import type { Item } from '../lib/types'
import { Button } from './button'
import { Icon } from './icon'
import { Preview } from './preview'

const IDEAS = ['Purple pricing card', 'Responsive navbar', 'Green analytics dashboard']

export function Assistant() {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState<Item | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  async function submit() {
    if (!prompt.trim()) return toast('Nhập mô tả giao diện.')
    const library = await loadLibrary()
    setResult(generate(prompt, [...library.values()].filter((v) => !v.template)))
  }
  function write(text: string) {
    setPrompt(text)
    field.current?.focus()
  }
  return (
    <>
      <form
        className="box grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit().catch(() => toast('Không tải được thư viện. Kiểm tra kết nối mạng.'))
        }}
      >
        <label className="field">
          Mô tả giao diện
          <textarea required maxLength={500} placeholder="Create a purple pricing card" ref={field} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((idea) => (
            <Button className="chip" key={idea} onClick={() => write(idea)}>
              {idea}
            </Button>
          ))}
        </div>
        <div className="flex gap-3">
          <button className="pill pill-main">
            Generate UI <Icon name="spark" />
          </button>
          <Button
            onClick={() => {
              setResult(null)
              write('')
            }}
          >
            Clear
          </Button>
        </div>
      </form>
      <section id="output" className="mt-6">
        {result && (
          <>
            <div className="toolbar mb-4">
              <h2>Mẫu đã chọn · {result.name}</h2>
              <Button icon="copy" onClick={() => copy(bundle(result)['Full Code'])}>
                Copy Code
              </Button>
            </div>
            <div className="grid lg:grid-cols-2 gap-4 min-w-0">
              <Preview item={result} />
              <pre tabIndex={0} className="box">
                <code>{bundle(result)['Full Code']}</code>
              </pre>
            </div>
          </>
        )}
      </section>
    </>
  )
}
