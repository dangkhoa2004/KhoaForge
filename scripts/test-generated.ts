// Generates real projects outside the repository, then installs, checks and builds each one.
//   node scripts/test-generated.ts [--only=react-full,vue-js] [--jobs=4] [--dir=path] [--keep]
// The "full" projects hold every component, icon, theme and badge, and also compile every template.
// Blazor, Vaadin and Flutter need dotnet, mvn and flutter on the PATH.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { PACKAGE_MANAGERS } from '../src/generator/catalog/versions.ts'
import { generateProject } from '../src/generator/core/generate.ts'
import { TEMPLATE_IDS } from '../src/generator/catalog/library.ts'
import { bytesOf } from '../src/generator/core/zip.ts'
import type { Config, FrameworkId, ProjectFile } from '../src/generator/types.ts'
import { configOf, MATRIX } from './matrix.ts'

const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
async function writeProject(config: Config, dir: string) {
  await writeFiles((await generateProject(config)).files, dir)
}
async function writeFiles(files: ProjectFile[], dir: string) {
  for (const file of files) {
    const path = join(dir, file.path)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, file.binary ? bytesOf(file.content) : file.content)
  }
}

const chosen = option('dir')
const base = chosen ? resolve(chosen) : await mkdtemp(join(tmpdir(), 'khoaforge-'))
await mkdir(base, { recursive: true })
const bin = join(base, '.tools', 'node_modules', '.bin')
const run = (command: string, cwd: string) =>
  new Promise<{ code: number | null; output: string }>((done) => {
    // One string with a shell, because npm is a .cmd file on Windows. Nothing here comes from outside.
    const child = spawn(command, { cwd, shell: true, env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1', FORCE_COLOR: '0', PATH: bin + delimiter + process.env.PATH } })
    let output = ''
    child.stdout.on('data', (d) => (output += d))
    child.stderr.on('data', (d) => (output += d))
    child.on('close', (code) => done({ code, output }))
  })

const failures: string[] = []
async function step(id: string, command: string, cwd: string) {
  const start = Date.now()
  const { code, output } = await run(command, cwd)
  const warnings = (output.match(/^.*\bwarn(ing)?\b.*$/gim) || []).filter((l) => !/npm warn|0 warnings/i.test(l))
  console.log(`${code ? 'FAIL' : 'ok  '} ${id}: ${command} (${((Date.now() - start) / 1000).toFixed(1)} s)${warnings.length ? '\n     ' + warnings.slice(0, 5).join('\n     ') : ''}`)
  if (code) {
    failures.push(`${id}: ${command}`)
    console.log(output.slice(0, 1500) + '\n…\n' + output.slice(-2500))
  }
  return !code
}

const wanted = option('only')?.split(',') ?? Object.keys(MATRIX)
const managers = new Set(wanted.map((id) => MATRIX[id].packageManager).filter((pm) => pm !== undefined && pm !== 'npm'))
if (managers.size && ![...managers].every((pm) => existsSync(join(bin, pm)))) {
  await mkdir(join(base, '.tools'), { recursive: true })
  await writeFile(join(base, '.tools', 'package.json'), '{"private":true}')
  await step('tools', `npm install --no-audit --no-fund ${[...managers].map((pm) => `${pm}@${PACKAGE_MANAGERS[pm]}`).join(' ')}`, join(base, '.tools'))
}

// Adds the files of all other templates. No page shows them, but type checks and compilers read them.
async function addTemplates(id: string, dir: string) {
  const own = /^(src\/templates|Library|wwwroot\/templates|src\/main\/(java|resources)\/site\/library|web\/templates|lib\/templates)\//
  for (const templateId of TEMPLATE_IDS) {
    const { files } = await generateProject({ ...configOf(id, templateId), selectedComponents: [] })
    await writeFiles(files.filter((f) => own.test(f.path)), dir)
  }
}
// 'dotnet publish' and friends install, check and build in one go.
const NATIVE: Partial<Record<FrameworkId, string[]>> = {
  blazor: ['dotnet publish -c Release -o publish --nologo -v q'],
  vaadin: ['mvn -B -q package'],
  'flutter-web': ['flutter pub get', 'flutter analyze', 'flutter test', 'flutter build web --no-wasm-dry-run'],
}

async function check(id: string) {
  const dir = join(base, id)
  const config = configOf(id)
  await writeProject(config, dir)
  if (id.endsWith('-full')) await addTemplates(id, dir)
  // Plain HTML needs no build.
  if (config.framework === 'html') return
  const native = NATIVE[config.framework]
  if (native) {
    for (const command of native) if (!(await step(id, command, dir))) return
    return
  }
  const pm = config.packageManager
  if (!(await step(id, pm === 'npm' ? 'npm install --no-audit --no-fund' : `${pm} install`, dir))) return
  const deps = config.deps
  const scripts = [
    config.language === 'typescript' && 'typecheck',
    deps.includes('eslint') && 'lint',
    deps.includes('vitest') && 'test',
    'build',
  ].filter(Boolean)
  for (const script of scripts) await step(id, `${pm} run ${script}`, dir)
}
const queue = [...wanted]
await Promise.all(Array.from({ length: Number(option('jobs')) || 4 }, async () => {
  for (let id = queue.shift(); id; id = queue.shift()) await check(id)
}))
if (!process.argv.includes('--keep') && !chosen) await rm(base, { recursive: true, force: true })
else console.log('Projects are in ' + base)
console.log(failures.length ? `\n${failures.length} failed:\n${failures.join('\n')}` : '\nEvery project passed.')
process.exitCode = failures.length ? 1 : 0
