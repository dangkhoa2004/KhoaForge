import { readFileSync } from 'node:fs'
import type { ReactNode } from 'react'
import { Marked } from 'marked'
import { BASE } from '../lib/routes'
import { REPOSITORY } from '../lib/site'
import { Entered } from './entered'
import { Intro } from './section'

const PAGES: Record<string, string> = { 'THIRD_PARTY.md': '/licenses/', 'PRIVACY.md': '/privacy/', 'TERMS.md': '/terms/' }
const marked = new Marked({
  walkTokens(token) {
    if (token.type !== 'link' || /^[a-z]+:/.test(token.href)) return
    token.href = token.href in PAGES ? BASE + PAGES[token.href] : `${REPOSITORY}/blob/main/${token.href}`
  },
})
// One of the documents in the root of the repository, rendered while the site is built.
export function Legal({ file, children }: { file: keyof typeof PAGES; children?: ReactNode }) {
  const text = readFileSync(`${process.cwd()}/${file}`, 'utf8')
  const [, title, body] = /^# (.+)\n([^]*)$/.exec(text.replaceAll('\r', ''))!
  return (
    <>
      <Intro title={title} />
      <article className="box legal" dangerouslySetInnerHTML={{ __html: marked.parse(body, { async: false }) }} />
      {children}
      <Entered />
    </>
  )
}
