// Starts "next dev" and then opens every kind of page once in the background. Next compiles a page
// when someone first asks for it, and starts another process for one with parameters, so the first
// click on each page would take a second or more.
//   npm run dev [-- options of next dev]
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const PAGES = ['', 'components/', 'component/holo-card/', 'templates/', 'template/saas-landing/', 'generator/', 'themes/', 'icons/', 'badges/', 'docs/', 'profile/', 'bookmarks/', 'login/', 'register/']
const LOCK = fileURLToPath(new URL('../.next/dev/lock', import.meta.url))

const started = Date.now()
const next = spawn(process.execPath, [createRequire(import.meta.url).resolve('next/dist/bin/next'), 'dev', ...process.argv.slice(2)], { stdio: 'inherit' })
let running = true
next.on('exit', (code) => {
  running = false
  process.exitCode = code ?? 0
})
// Ctrl+C reaches Next as well. It stops by itself, and this process ends after it.
process.on('SIGINT', () => {})
process.on('SIGTERM', () => next.kill('SIGTERM'))

// Next writes its address here, because another port is taken when 3000 is in use.
async function address() {
  while (running) {
    const lock = await readFile(LOCK, 'utf8').then(JSON.parse).catch(() => null)
    if (lock?.startedAt >= started) return String(lock.appUrl)
    await wait(200)
  }
}
const origin = await address()
// One after the other, so that a page the visitor opens meanwhile does not have to wait long.
for (const page of origin ? PAGES : []) {
  if (!running) break
  await fetch(`${origin}/${page}`).then((r) => r.arrayBuffer()).catch(() => {})
}
