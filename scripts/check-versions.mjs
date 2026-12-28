// Compares generator/catalog/versions.js with the npm registry. Changes nothing.
//   node scripts/check-versions.mjs
// Fails when a pinned version is missing, deprecated or younger than MIN_DAYS. pnpm refuses
// packages from the last 24 hours, and a short wait also avoids most compromised releases.
import { NPM } from '../generator/catalog/versions.js'

const MIN_DAYS = 3
// Held back on purpose, so newer versions are not suggested.
const HELD = {
  typescript: 'typescript-eslint and eslint-config-next need a version below 6.1',
  '@types/node': 'follows the Node.js LTS line in CATALOG.nodeImage',
}
const cutoff = Date.now() - MIN_DAYS * 864e5
const stable = (v) => /^\d+\.\d+\.\d+$/.test(v)
const compare = (a, b) => a.split('.').reduce((r, x, i) => r || x - b.split('.')[i], 0)

const rows = await Promise.all(
  Object.entries(NPM).map(async ([name, version]) => {
    const response = await fetch('https://registry.npmjs.org/' + name.replace('/', '%2f'))
    if (!response.ok) return { name, problem: 'HTTP ' + response.status }
    const data = await response.json()
    const old = Object.keys(data.versions).filter((v) => stable(v) && Date.parse(data.time[v]) < cutoff && !data.versions[v].deprecated)
    const ceiling = data['dist-tags'].latest
    const best = old.filter((v) => compare(v, ceiling) <= 0).sort(compare).at(-1)
    const entry = data.versions[version]
    const problem = !entry
      ? 'does not exist'
      : entry.deprecated
        ? 'deprecated: ' + entry.deprecated
        : Date.parse(data.time[version]) > cutoff && `published ${data.time[version].slice(0, 10)}, less than ${MIN_DAYS} days ago`
    return { name, version, best, problem }
  }),
)
for (const { name, version, best, problem } of rows)
  if (problem) console.log(`PROBLEM ${name}@${version}: ${problem}. Newest suitable version: ${best}`)
  else if (best !== version) console.log(`${HELD[name] ? 'held   ' : 'update '} ${name}: ${version} -> ${best}${HELD[name] ? ` (${HELD[name]})` : ''}`)
const bad = rows.filter((r) => r.problem).length
console.log(bad ? `${bad} problem(s).` : `${rows.length} pinned versions are available and old enough.`)
process.exitCode = bad ? 1 : 0
