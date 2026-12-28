import { BUNDLES, DEPENDENCIES } from '../catalog/dependencies.js'
import { FRAMEWORKS } from '../catalog/frameworks.js'
import { NPM } from '../catalog/versions.js'

const forFramework = (value, framework) =>
  Array.isArray(value) ? value : value?.[framework] || value?.['*'] || []
const ORDER = Object.keys(DEPENDENCIES)

// Turns chosen IDs into choices and packages. Every problem carries `fixes`, lists of { add }
// and { remove } steps that the UI offers as buttons.
export function resolve(config) {
  const { framework, language } = config
  const f = FRAMEWORKS[framework]
  const errors = []
  const active = new Set()

  for (const id of config.deps) {
    const d = Object.hasOwn(DEPENDENCIES, id) ? DEPENDENCIES[id] : null
    if (!d) errors.push({ code: 'unknown', params: { id }, fixes: [[{ remove: id }]] })
    else if (!d.frameworks.includes(framework)) {
      const instead = d.instead?.[framework] || []
      errors.push({
        code: instead.length ? 'unsupportedInstead' : 'unsupported',
        params: { id, framework, instead },
        fixes: [...instead.map((other) => [{ remove: id }, { add: other }]), [{ remove: id }]],
      })
    } else active.add(id)
  }
  const selected = ORDER.filter((id) => active.has(id))
  const groups = new Map()
  for (const id of selected) {
    const group = DEPENDENCIES[id].exclusive
    if (group) groups.set(group, [...(groups.get(group) || []), id])
  }
  for (const ids of groups.values())
    if (ids.length > 1)
      errors.push({
        code: 'exclusive',
        params: { ids },
        fixes: ids.map((keep) => ids.filter((id) => id !== keep).map((id) => ({ remove: id }))),
      })

  const warnings = []
  if (active.has('github-actions') && !active.has('vitest') && !active.has('eslint') && f.packageManagers.length)
    warnings.push({ code: 'ciWithoutChecks', params: {} })

  // `by` says why a package is there: base, bundle or the ID of a choice.
  const sources = { prod: new Map(), dev: new Map() }
  const put = (kind, names, by) => {
    for (const name of names || []) {
      if (!NPM[name]) throw Error('No version for ' + name)
      if (!sources[kind].has(name)) sources[kind].set(name, by)
    }
  }
  const typed = language === 'typescript'
  put('prod', f.prod, 'base')
  put('dev', f.dev, 'base')
  if (typed) put('dev', f.ts, 'base')
  for (const id of selected) {
    const d = DEPENDENCIES[id]
    put('prod', forFramework(d.prod, framework), id)
    put('dev', forFramework(d.dev, framework), id)
    if (typed) put('dev', forFramework(d.ts, framework), id)
  }
  for (const b of BUNDLES) if (b.when.every((id) => active.has(id))) put('prod', b.prod, 'bundle')
  // A package needed at runtime must not be listed twice.
  for (const name of sources.prod.keys()) sources.dev.delete(name)
  // npm refuses to install a package into a project of the same name.
  if (sources.prod.has(config.name) || sources.dev.has(config.name))
    errors.push({ field: 'name', code: 'nameIsPackage', params: { name: config.name }, fixes: [] })

  const packages = Object.fromEntries(
    Object.entries(sources).map(([kind, map]) => [
      kind,
      [...map].map(([name, by]) => ({ name, version: NPM[name], by })).sort((a, b) => (a.name < b.name ? -1 : 1)),
    ]),
  )
  return { selected, packages, errors, warnings }
}
