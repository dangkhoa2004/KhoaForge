// HTML of the numbered form sections. Pure functions of the context, without events or state.
import { BADGES, SHAPES, SIZES, TONES } from '../catalog/badges.js'
import { CATEGORIES, DEPENDENCIES, dependenciesOf } from '../catalog/dependencies.js'
import { FRAMEWORKS } from '../catalog/frameworks.js'
import { ICON_COLORS, ICON_SIZES, ICON_STROKES, iconSvg } from '../catalog/icons.js'
import { COMPONENTS, iconOf, ICONS, TEMPLATES } from '../catalog/library.js'
import { PRESETS } from '../catalog/presets.js'
import { THEMES, themeOf } from '../catalog/themes.js'

const depName = (id) => DEPENDENCIES[id]?.name || id
export function errorText({ code, params = {} }, t) {
  const names = { ...params }
  if (params.id) names.id = depName(params.id)
  if (Array.isArray(params.ids)) names.ids = params.ids.map(depName).join(', ')
  return t((code === 'ciWithoutChecks' ? 'w_' : 'e_') + code, names)
}
const fieldErrors = ({ errors, t, site: { esc } }, field) => {
  const list = errors.filter((e) => e.field === field)
  return `<p class="g-error" id="g-error-${field}" ${list.length ? '' : 'hidden'}>${list
    .map((e) => esc(errorText(e, t)) + (e.code === 'slug' && e.params.slug ? ` <button type="button" class="g-link" data-g="slug" data-id="${esc(e.params.slug)}">${esc(t('e_useSlug', e.params))}</button>` : ''))
    .join(' ')}</p>`
}
const choices = (name, label, list, value, esc) =>
  `<fieldset class="g-field"><legend>${label}</legend><div class="segment">${list
    .map(([id, text]) => `<label><input type="radio" name="${name}" value="${esc(id)}" ${id === value ? 'checked' : ''}><span>${esc(text)}</span></label>`)
    .join('')}</div></fieldset>`
const select = (name, label, list, value, esc, extra = '') =>
  `<label class="field">${label}<select name="${name}" ${extra}>${list
    .map(([id, text]) => `<option value="${esc(id)}" ${String(id) === String(value) ? 'selected' : ''}>${esc(text)}</option>`)
    .join('')}</select></label>`

export const presets = ({ t, site: { esc } }) =>
  `<span>${t('presets')}</span>${PRESETS.map((p) => `<button type="button" class="chip" data-g="preset" data-id="${p.id}">${esc(p.name)}</button>`).join('')}`

export function projectSection(c) {
  const { config, t, site: { esc } } = c
  const f = FRAMEWORKS[config.framework]
  const input = (name, value, max, extra = '') =>
    `<label class="field">${t(name)}<input name="${name}" value="${esc(value)}" maxlength="${max}" autocomplete="off" spellcheck="false" aria-describedby="g-error-${name}${name === 'name' ? ' g-hint-name' : ''}" ${extra}></label>`
  return `<fieldset class="g-field"><legend>${t('framework')}</legend><div class="g-frameworks">${Object.entries(FRAMEWORKS)
    .map(([id, x]) => `<label class="g-pick"><input type="radio" name="framework" value="${id}" ${id === config.framework ? 'checked' : ''}><span><i class="g-mark" style="--mark:${x.accent}" aria-hidden="true">${x.mark}</i><b>${x.name}</b><small>${x.versions[0]}</small></span></label>`)
    .join('')}</div></fieldset>
  <div class="g-two">
    ${f.versions.length > 1 ? select('version', t('framework'), f.versions.map((v) => [v, v]), config.version, esc) : ''}
    ${f.languages.length > 1 ? choices('language', t('codeLanguage'), f.languages.map((l) => [l, l === 'typescript' ? 'TypeScript' : 'JavaScript']), config.language, esc) : ''}
    ${f.packageManagers.length ? choices('packageManager', t('packageManager'), f.packageManagers.map((p) => [p, p]), config.packageManager, esc) : ''}
  </div>
  <div class="g-two">
    <div class="g-wide">${input('name', config.name, 100, 'required')}<p class="g-hint" id="g-hint-name">${t('nameHint')}</p><div id="g-e-name"></div></div>
    <div class="g-wide">${input('description', config.description, 200)}</div>
    <div>${input('projectVersion', config.projectVersion, 40)}<div id="g-e-projectVersion"></div></div>
    <div>${input('author', config.author, 100)}</div>
  </div>`
}
export const inputErrors = (c, field) => fieldErrors(c, field)

// ----- Pickers for the library: templates and components share one kind of list. -----
export const PICKERS = {
  template: { all: Object.values(TEMPLATES), field: 'templateId', type: 'radio' },
  component: { all: Object.values(COMPONENTS), field: 'selectedComponents', type: 'checkbox' },
}
const matches = (norm, query) => {
  const words = norm(query).trim().split(/[\s-]+/).filter(Boolean)
  return (text) => words.every((w) => norm(text).includes(w))
}
const isOn = ({ config }, kind, id) => (kind === 'template' ? config.templateId === id : config.selectedComponents.includes(id))
export function findItems(c, kind) {
  const { query, category, only } = c.pick[kind]
  const fits = matches(c.site.norm, query)
  return PICKERS[kind].all.filter((x) => (!category || x.category === category) && (!only || isOn(c, kind, x.id)) && fits(`${x.name} ${x.category} ${x.id} ${x.tags.join(' ')}`))
}
// "Select all" follows the current search, so its label says how many it will add.
const bulk = (t, kind, { found, all, chosen }) =>
  `<div class="g-bulk"><span role="status">${t('chosenOf', { n: chosen, all })}</span>
  <button type="button" class="chip" data-g="all" data-id="${kind}" ${found ? '' : 'disabled'}>${found === all ? t('selectAll') : t('selectFound', { n: found })}</button>
  <button type="button" class="chip" data-g="none" data-id="${kind}" ${chosen ? '' : 'disabled'}>${t('clear')}</button></div>`

export function picker(c, kind) {
  const { t, pick, site: { esc } } = c
  const { all } = PICKERS[kind]
  const groups = [...new Set(all.map((x) => x.category))].sort()
  const { query, category, only } = pick[kind]
  return `<div class="filters g-find"><input type="search" name="find.${kind}" aria-label="${t('find_' + kind)}" placeholder="${t('find_' + kind)}" value="${esc(query)}">
  ${kind === 'component' ? `<select name="group.${kind}" aria-label="${t('category')}"><option value="">${t('all')}</option>${groups.map((g) => `<option value="${esc(g)}" ${g === category ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}</div>
  <div id="g-bulk-${kind}"></div>
  ${kind === 'component' ? `<label class="g-only"><input type="checkbox" name="only.${kind}" ${only ? 'checked' : ''}> ${t('onlyChosen')}</label>` : ''}
  <div id="g-list-${kind}"></div>`
}
export function pickerBar(c, kind) {
  if (kind === 'template') return `<p class="g-status">${c.t('current')} <b>${c.site.esc(TEMPLATES[c.config.templateId].name)}</b></p>`
  return bulk(c.t, kind, { found: findItems(c, kind).length, all: PICKERS[kind].all.length, chosen: c.config.selectedComponents.length })
}
export function pickerList(c, kind) {
  const { t, site: { esc, icon } } = c
  const { field, type } = PICKERS[kind]
  const found = findItems(c, kind)
  if (!found.length) return `<p class="g-none" role="status">${t('noItems')}</p>`
  return `<div class="g-scroll g-templates" data-lenis-prevent tabindex="-1" ${kind === 'template' ? `role="radiogroup" aria-label="${t('s2')}"` : ''}>${found
    .map((x) => `<div class="g-template"><label class="g-pick"><input type="${type}" name="${field}" value="${x.id}" ${isOn(c, kind, x.id) ? 'checked' : ''}><span><span class="g-thumb" data-thumb="${x.id}"></span><b>${esc(x.name)}</b><small>${esc(x.category)}${x.themed ? ' · ' + t('themed') : ''}</small></span></label><button type="button" class="ib" data-g="look" data-id="${x.id}" aria-label="${esc(t('previewTemplate', x))}" title="${esc(t('previewTemplate', x))}">${icon('eye', 18)}</button></div>`)
    .join('')}</div>`
}

export function themeSection(c) {
  const { config, t, shownTheme, site: { esc } } = c
  const n = config.themeIds.length
  return `${bulk(t, 'theme', { found: THEMES.length, all: THEMES.length, chosen: n }).replace(`data-g="none" data-id="theme"`, `data-g="none" data-id="theme" ${n < 2 ? 'disabled' : ''}`)}
  <p class="g-status" role="status">${n > 1 ? t('manyThemes', { n }) : t('oneTheme')}${TEMPLATES[config.templateId].themed ? '' : ' ' + t('ownPalette', { name: esc(TEMPLATES[config.templateId].name) })}</p>
  <div class="g-scroll g-themes" data-lenis-prevent tabindex="-1">${THEMES.map((x) => {
    const on = config.themeIds.includes(x.id)
    const isDefault = x.id === config.defaultThemeId
    return `<div class="g-theme" ${on ? 'data-on' : ''}><label><input type="checkbox" name="themeIds" value="${x.id}" ${on ? 'checked' : ''}><span class="g-swatch" style="background:${x.colors.canvas}">${['accent', 'text', 'muted', 'soft'].map((k) => `<i style="background:${x.colors[k]}"></i>`).join('')}</span><b>${esc(x.name)}</b></label>
    <div class="g-theme-actions"><button type="button" class="g-link" data-g="look-theme" data-id="${x.id}" aria-pressed="${shownTheme === x.id}" aria-label="${esc(t('look') + ': ' + x.name)}">${shownTheme === x.id ? t('looking') : t('look')}</button>${on ? (isDefault ? `<span class="g-default">${t('isDefault')}</span>` : `<button type="button" class="g-link" data-g="default-theme" data-id="${x.id}" aria-label="${esc(t('makeDefault') + ': ' + x.name)}">${t('makeDefault')}</button>`) : ''}</div></div>`
  }).join('')}</div>${fieldErrors(c, 'themeIds')}`
}

export function findIcons({ iconQuery, iconCategory, site: { norm } }) {
  const fits = matches(norm, iconQuery)
  const list = ICONS.filter((x) => (!iconCategory || x.category === iconCategory) && fits(`${x.name} ${x.category}`))
  const word = norm(iconQuery).trim()
  const rank = ({ name }) => (name === word ? 0 : name.startsWith(word) ? 1 : 2)
  return word ? list.sort((a, b) => rank(a) - rank(b)) : list
}
export function iconSection(c) {
  const { config, t, site: { esc } } = c
  const custom = !ICON_COLORS.includes(config.iconColor)
  const groups = [...new Set(ICONS.map((i) => i.category))].sort()
  return `<div class="filters g-find"><input type="search" name="iconQuery" aria-label="${t('searchIcons')}" placeholder="${t('searchIcons')}" value="${esc(c.iconQuery)}">
  <select name="iconCategory" aria-label="${t('category')}"><option value="">${t('all')}</option>${groups.map((g) => `<option value="${esc(g)}" ${g === c.iconCategory ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
  <div id="g-bulk-icon"></div>
  <div id="g-icon-grid"></div>
  <div class="g-options">
    ${select('iconSize', t('size'), ICON_SIZES.map((n) => [n, n + ' px']), config.iconSize, esc)}
    ${select('iconStroke', t('stroke'), ICON_STROKES.map((n) => [n, n]), config.iconStroke, esc)}
    ${select('iconColor', t('color'), [['currentColor', t('textColor')], ...['accent', 'muted'].map((k) => [k, t(k)]), ['custom', t('custom')]], custom ? 'custom' : config.iconColor, esc)}
    ${custom ? `<label class="field">${t('customColor')}<input type="color" name="iconCustom" value="${esc(config.iconColor)}"></label>` : ''}
  </div>
  <div id="g-icon-chosen"></div>`
}
export const iconBar = (c) => bulk(c.t, 'icon', { found: findIcons(c).length, all: ICONS.length, chosen: c.config.selectedIcons.length })
export function iconGrid(c) {
  const found = findIcons(c)
  if (!found.length) return `<p class="g-none" role="status">${c.t('noIcons')}</p>`
  return `<div class="g-icons" tabindex="-1">${found
    .map((i) => `<button type="button" class="ib" data-g="icon" data-id="${i.name}" aria-pressed="false" aria-label="${i.name}" title="${i.name}">${iconSvg(i, { size: 22, stroke: c.config.iconStroke })}</button>`)
    .join('')}</div>`
}
const SHOWN = 24
export function iconChosen({ config, t, allIcons, site: { icon } }) {
  const n = config.selectedIcons.length
  const theme = themeOf(config.defaultThemeId).colors
  const color = theme[config.iconColor] || (config.iconColor === 'currentColor' ? theme.text : config.iconColor)
  const shown = allIcons ? config.selectedIcons : config.selectedIcons.slice(0, SHOWN)
  return `${n ? `<h3>${t('chosenIcons', { n })}</h3>
  <ul class="g-chosen">${shown.map((name) => `<li><span class="g-tile" style="background:${theme.canvas}">${iconSvg(iconOf.get(name), { size: config.iconSize, stroke: config.iconStroke, color })}</span><span>${name}</span><button type="button" class="ib" data-g="svg" data-id="${name}" aria-label="${t('getSvg', { name })}" title="${t('getSvg', { name })}">${icon('download', 16)}</button><button type="button" class="ib" data-g="icon" data-id="${name}" aria-label="${t('remove', { name })}" title="${t('remove', { name })}">${icon('close', 16)}</button></li>`).join('')}</ul>${n > SHOWN ? `<button type="button" class="chip" data-g="all-icons" aria-expanded="${!!allIcons}">${allIcons ? t('less') : t('moreOf', { n: n - SHOWN })}</button>` : ''}` : ''}
  <div class="g-get"><button type="button" class="chip" data-g="get-icons" ${n ? '' : 'disabled aria-describedby="g-need-icon"'}>${icon('download', 16)}${n === 1 ? t('downloadIcon') : t('downloadIcons')}</button>${n ? '' : `<span class="g-hint" id="g-need-icon">${t('needIcon')}</span>`}</div>`
}

export function badgeSection(c) {
  const { config, t, site: { esc, icon } } = c
  const chosen = config.selectedBadges
  const pairs = (list) => list.map((k) => [k, t(k)])
  return `${bulk(t, 'badge', { found: BADGES.length, all: BADGES.length, chosen: chosen.length })}<div class="g-badges">${BADGES.map((b) => `<label class="g-pick"><input type="checkbox" name="selectedBadges" value="${b.id}" ${chosen.includes(b.id) ? 'checked' : ''}><span><span class="g-badge" data-badge="${b.id}"></span><small>${b.name}</small></span></label>`).join('')}</div>
  ${chosen.length ? `<h3>${t('customise')}</h3>${config.selectedIcons.length ? '' : `<p class="g-hint">${t('needIconFirst')}</p>`}<div class="g-badge-options">${chosen.map((id) => {
    const o = c.badgeOptions[id]
    const b = BADGES.find((x) => x.id === id)
    return `<fieldset><legend>${b.name}</legend><span class="g-badge" data-badge="${id}"></span><div class="g-options">
    <label class="field">${t('badgeText')}<input name="badge.${id}.text" maxlength="30" value="${esc(o.text)}" autocomplete="off"></label>
    ${select(`badge.${id}.tone`, t('tone'), pairs(TONES), o.tone, esc)}${select(`badge.${id}.size`, t('size'), pairs(SIZES), o.size, esc)}${select(`badge.${id}.shape`, t('shape'), pairs(SHAPES), o.shape, esc)}
    ${config.selectedIcons.length ? select(`badge.${id}.icon`, t('icon'), [['', t('noIcon')], ...config.selectedIcons.map((x) => [x, x])], o.icon, esc) : ''}</div></fieldset>`
  }).join('')}</div>` : ''}
  <div class="g-get"><button type="button" class="chip" data-g="get-badges" ${chosen.length ? '' : 'disabled aria-describedby="g-need-badge"'}>${icon('download', 16)}${t('downloadBadges')}</button>${chosen.length ? '' : `<span class="g-hint" id="g-need-badge">${t('needBadge')}</span>`}</div>`
}

export function dependencySection(c) {
  const { config, t, lang, resolution, errors, warnings, site: { esc, icon } } = c
  const nodeOnly = FRAMEWORKS[config.framework].packageManagers.length > 0
  const source = (by) => (by === 'base' ? t('base') : by === 'bundle' ? t('auto') : depName(by))
  const list = (kind, label) => {
    const items = resolution?.packages[kind] || []
    return items.length ? `<div><h4>${label} <small>${items.length}</small></h4><ul>${items.map((p) => `<li><code>${p.name}</code> <span>${p.version}</span> <small>${esc(source(p.by))}</small></li>`).join('')}</ul></div>` : ''
  }
  return `${nodeOnly ? '' : `<p class="g-hint">${t('noNpm', FRAMEWORKS[config.framework])}</p>`}<div class="toolbar"><h3>${t('chosenDeps', { n: config.deps.length })}</h3><button type="button" class="pill pill-soft" data-g="deps" aria-haspopup="dialog">${icon('plus', 17)}${t('addDeps')}</button></div>
  ${config.deps.length ? `<ul class="g-deps">${config.deps.map((id) => `<li><div><b>${esc(depName(id))}</b><small>${esc(DEPENDENCIES[id]?.text[lang === 'vi' ? 0 : 1] || '')}</small></div><button type="button" class="ib" data-g="drop" data-id="${esc(id)}" aria-label="${esc(t('remove', { name: depName(id) }))}">${icon('close', 17)}</button></li>`).join('')}</ul>` : `<p class="g-hint">${t('noDeps')}</p>`}
  ${conflicts({ errors, t, site: c.site })}
  ${warnings.map((w) => `<p class="g-warning">${icon('warning', 17)}${esc(errorText(w, t))}</p>`).join('')}
  ${nodeOnly ? `<details class="g-packages"><summary>${t('packages')}</summary>${list('prod', t('runtime'))}${list('dev', t('development'))}</details>` : ''}`
}
// Dependency problems, each with buttons that solve it.
export function conflicts({ errors, t, site: { esc, icon } }) {
  const label = (steps, error) => {
    const add = steps.find((s) => s.add)
    if (add) return t('swap', { name: depName(add.add) })
    if (error.code !== 'exclusive') return t('drop', { name: depName(steps[0].remove) })
    return t('keep', { name: depName(error.params.ids.find((id) => !steps.some((s) => s.remove === id))) })
  }
  return errors
    .filter((e) => e.fixes?.length)
    .map((e) => `<div class="g-conflict" role="alert"><p>${icon('warning', 17)}${esc(errorText(e, t))}</p><div>${e.fixes.map((steps) => `<button type="button" class="chip" data-g="fix" data-id="${esc(JSON.stringify(steps))}">${esc(label(steps, e))}</button>`).join('')}</div></div>`)
    .join('')
}
export function dependencyList({ config, t, lang, depQuery, site: { esc, norm } }) {
  const words = norm(depQuery).trim().split(/\s+/).filter(Boolean)
  const found = dependenciesOf(config.framework).filter((id) => {
    const d = DEPENDENCIES[id]
    const text = norm([d.name, d.keywords, ...d.text, id, t(d.category)].join(' '))
    return words.every((w) => text.includes(w))
  })
  if (!found.length) return `<p class="g-none" role="status">${t('noMatch')}</p>`
  return CATEGORIES.filter((k) => found.some((id) => DEPENDENCIES[id].category === k))
    .map((k) => `<fieldset><legend>${t(k)}</legend>${found.filter((id) => DEPENDENCIES[id].category === k).map((id) => `<label class="result"><input type="checkbox" name="deps" value="${id}" ${config.deps.includes(id) ? 'checked' : ''}><span><b>${esc(DEPENDENCIES[id].name)}</b><small>${esc(DEPENDENCIES[id].text[lang === 'vi' ? 0 : 1])}</small></span></label>`).join('')}</fieldset>`)
    .join('')
}
