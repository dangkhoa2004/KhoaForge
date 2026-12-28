// The Generator page. The site loads this module when #/generator opens.
import { BADGES } from './catalog/badges.js'
import { dependenciesOf } from './catalog/dependencies.js'
import { ICON_COLORS } from './catalog/icons.js'
import { COMPONENTS, iconOf, TEMPLATES } from './catalog/library.js'
import { PRESETS } from './catalog/presets.js'
import { THEME_IDS, themeOf } from './catalog/themes.js'
import { check, generateBadges, generateIcons, generateProject, renderItem, renderPreview } from './core/generate.js'
import { fromParams, toParams } from './core/share.js'
import * as storage from './core/storage.js'
import { defaultConfig, switchFramework, validate } from './core/validate.js'
import { buildZip } from './core/zip.js'
import { htmlBadge } from './generators/badge.js'
import { badgesCss, themesCss } from './generators/styles.js'
import { LANGUAGES, translator } from './i18n.js'
import * as ui from './ui/sections.js'
import { source, totalSize, tree } from './ui/files.js'

const UI_KEY = 'khoaforge:generator-ui'
const DEVICES = { desktop: 1280, phone: 390 }

export function mountGenerator(main, params, site) {
  const { esc, icon, toast, copy, openDialog, modal } = site
  const $ = (q, root = main) => root.querySelector(q)
  const saved = readUi()
  const shared = fromParams(params)
  const c = {
    site,
    lang: saved.lang === 'en' ? 'en' : 'vi',
    // A shared link wins over the stored configuration.
    config: shared?.config || storage.load() || defaultConfig(),
    errors: [], warnings: [], resolution: null, badgeOptions: {},
    pick: { template: { query: '' }, component: { query: '', category: '', only: false } }, iconQuery: '', iconCategory: '', allIcons: false,
    depQuery: '', lookTheme: null, notice: '',
  }
  const view = { tab: 'preview', page: 'home', device: innerWidth < 640 ? 'phone' : 'desktop', open: new Set(['src', 'src/templates']), path: '', result: null, collapsed: false, busy: false }
  let t = (c.t = translator(c.lang))
  let gone = false
  if (shared) c.notice = !shared.config ? t('badLink') : shared.ignored.length ? t('ignored', { ids: shared.ignored.join(', ') }) : ''
  Object.defineProperty(c, 'shownTheme', {
    get: () => c.lookTheme || c.config.defaultThemeId,
  })

  // ----- Painting -----
  // Replaces a part only when its key changed, and puts the focus back where it was.
  const painted = new Map()
  function paint(selector, html, key = html) {
    const el = $(selector)
    if (painted.get(el) === key) return false
    painted.set(el, key)
    const active = el.contains(document.activeElement) ? document.activeElement : null
    const field = active?.matches('.select') ? active.nextElementSibling : active
    const same = field?.name
      ? `[name="${CSS.escape(field.name)}"]${/^(radio|checkbox)$/.test(field.type) ? `[value="${CSS.escape(field.value)}"]` : ''}`
      : field?.dataset.g && `[data-g="${field.dataset.g}"]${field.dataset.id ? `[data-id="${CSS.escape(field.dataset.id)}"]` : ''}`
    const scroll = [...el.querySelectorAll('[data-lenis-prevent], .g-icons')].map((x) => x.scrollTop)
    el.innerHTML = html
    el.querySelectorAll('select').forEach(site.dressSelect)
    el.querySelectorAll('[data-lenis-prevent], .g-icons').forEach((x, i) => (x.scrollTop = scroll[i] || 0))
    if (active) {
      const next = same && $(same, el)
      const target = next?.matches('select') ? next.previousElementSibling : next
      ;(target && !target.disabled ? target : el.closest('[tabindex]') || el).focus({ preventScroll: true })
    }
    return true
  }

  function skeleton() {
    const section = (n, id, extra = '') =>
      `<section class="box g-section" id="g-s${n}" tabindex="-1" aria-labelledby="g-h${n}"><h2 id="g-h${n}"><span>${n}</span>${t('s' + n)}</h2>${extra}<div id="${id}"></div></section>`
    painted.clear()
    main.classList.add('g-main')
    main.lang = c.lang
    main.innerHTML = `<div class="intro g-intro"><div><h1 class="display">KhoaForge Generator</h1><p class="text-ink2 mt-3">${t('intro')}</p></div>
      <div class="g-tools"><div class="segment" role="radiogroup" aria-label="${t('language')}">${LANGUAGES.map(([id, name]) => `<label lang="${id}"><input type="radio" name="lang" value="${id}" ${id === c.lang ? 'checked' : ''}><span>${name}</span></label>`).join('')}</div></div></div>
    <p class="g-notice" id="g-notice" role="status" ${c.notice ? '' : 'hidden'}>${esc(c.notice)}</p>
    <div class="g-presets" id="g-presets"></div>
    <div class="g-layout">
      <form class="g-form" novalidate>
        ${section(1, 'g-project')}
        ${section(2, 'g-template', `<p class="g-lead">${t('s2d')}</p>`)}
        ${section(3, 'g-component', `<p class="g-lead">${t('s3d')}</p>`)}
        ${section(4, 'g-theme', `<p class="g-lead">${t('s4d')}</p>`)}
        ${section(5, 'g-icon', `<p class="g-lead">${t('s5d')}</p>`)}
        ${section(6, 'g-badge', `<p class="g-lead">${t('s6d')}</p>`)}
        ${section(7, 'g-dependency', `<p class="g-lead">${t('s7d')}</p>`)}
      </form>
      <section class="g-panel box" aria-label="${t('view')}">
        <div class="g-panel-head">
          <div class="g-tabs" role="tablist" aria-label="${t('view')}">${[['preview', 's8'], ['source', 's9']].map(([id, key]) => `<button type="button" role="tab" id="g-tab-${id}" aria-controls="g-${id}" data-g="tab" data-id="${id}">${t(key)}</button>`).join('')}</div>
          <button type="button" class="ib" id="g-collapse" data-g="collapse"></button>
        </div>
        <div id="g-preview" role="tabpanel" aria-labelledby="g-tab-preview"><div id="g-preview-bar"></div><div class="g-stage" data-size="${view.device}"></div></div>
        <div id="g-source" role="tabpanel" aria-labelledby="g-tab-source"><div id="g-tree" class="g-tree" data-lenis-prevent></div><div id="g-file"></div></div>
      </section>
    </div>
    <div class="g-bar" id="g-bar"></div>`
    fitter.disconnect()
    fitter.observe($('.g-stage'))
    frame = null
    previewKey = ''
  }

  function render() {
    const { config } = c
    const result = check(config)
    c.errors = result.errors
    c.warnings = result.warnings
    c.resolution = result.resolution
    c.badgeOptions = result.config?.badgeOptions || {}
    const { framework, language, packageManager } = config
    // Typed text is left out of the keys, so typing never replaces the field (or an unfinished
    // Vietnamese syllable).
    paint('#g-presets', ui.presets(c))
    paint('#g-project', ui.projectSection(c), JSON.stringify([framework, language, packageManager, c.reload]))
    for (const field of ['name', 'projectVersion']) {
      paint('#g-e-' + field, ui.inputErrors(c, field))
      $(`[name="${field}"]`).setAttribute('aria-invalid', c.errors.some((e) => e.field === field))
    }
    renderPicker('template')
    renderPicker('component')
    paint('#g-theme', ui.themeSection(c))
    renderIcons()
    const options = config.selectedBadges.map((id) => ({ ...c.badgeOptions[id], text: 0 }))
    paint('#g-badge', ui.badgeSection(c), JSON.stringify([config.selectedBadges, options, config.selectedIcons, c.reload]))
    drawBadges()
    paint('#g-dependency', ui.dependencySection(c))
    renderDialog()
    renderPanel()
    renderBar()
  }

  function renderPicker(kind) {
    const { query, category, only } = c.pick[kind]
    const chosen = kind === 'template' ? [c.config.templateId] : c.config.selectedComponents
    paint('#g-' + kind, ui.picker(c, kind), c.lang + c.reload)
    paint('#g-bulk-' + kind, ui.pickerBar(c, kind))
    if (paint('#g-list-' + kind, ui.pickerList(c, kind), JSON.stringify([query, category, only && chosen]))) watchThumbnails()
    const on = new Set(chosen)
    for (const x of main.querySelectorAll(`[name=${ui.PICKERS[kind].field}]`)) x.checked = on.has(x.value)
  }
  function renderIcons() {
    const { config } = c
    paint('#g-icon', ui.iconSection(c), JSON.stringify([config.iconSize, config.iconStroke, ICON_COLORS.includes(config.iconColor) ? config.iconColor : 'custom', c.reload]))
    paint('#g-bulk-icon', ui.iconBar(c))
    paint('#g-icon-grid', ui.iconGrid(c), JSON.stringify([c.iconQuery, c.iconCategory, config.iconStroke]))
    const on = new Set(config.selectedIcons)
    for (const b of main.querySelectorAll('#g-icon-grid [data-id]')) b.setAttribute('aria-pressed', on.has(b.dataset.id))
    paint('#g-icon-chosen', ui.iconChosen(c))
  }

  // Badges are drawn in a shadow root, with the same CSS that the project gets.
  function drawBadges() {
    const theme = themeOf(c.shownTheme)
    const css = themesCss({ defaultTheme: theme }).replace(':root', ':host') + badgesCss() + '.icon{stroke-width:2}:host{display:inline-flex;max-width:100%;padding:8px;border-radius:10px;background:var(--canvas);font-family:system-ui,sans-serif}'
    for (const host of main.querySelectorAll('.g-badge')) {
      const base = BADGES.find((b) => b.id === host.dataset.badge)
      const options = { ...base.defaults, ...c.badgeOptions[base.id] }
      const drawing = iconOf.get(options.icon)
      const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
      const html = `<style>${css}</style>` + htmlBadge({ ...options, look: base.look, icon: drawing })
      if (painted.get(host) !== html) {
        painted.set(host, html)
        root.innerHTML = html
      }
    }
  }

  // ----- Preview -----
  let frame = null
  let previewKey = ''
  let previewTimer
  const newFrame = (html, title, { scripts = true, cls = '' } = {}) => {
    const el = document.createElement('iframe')
    el.setAttribute('sandbox', scripts ? 'allow-scripts allow-forms' : '')
    el.setAttribute('referrerpolicy', 'no-referrer')
    el.title = title
    el.className = cls
    el.srcdoc = html
    return el
  }
  function fit() {
    const stage = $('.g-stage')
    if (!stage || !frame) return
    const width = DEVICES[view.device]
    const scale = Math.min(1, stage.clientWidth / width)
    for (const el of stage.children) Object.assign(el.style, { width: width + 'px', height: stage.clientHeight / scale + 'px', transform: `scale(${scale})`, left: Math.max(0, (stage.clientWidth - width * scale) / 2) + 'px' })
  }
  const fitter = new ResizeObserver(fit)

  // A preview never needs a valid name or version, so a half-typed field does not blank it.
  const previewConfig = (change) => {
    const { config } = validate({ ...c.config, ...change })
    if (!config.name || c.errors.some((e) => e.field === 'name')) config.name = 'my-awesome-app'
    config.projectVersion = '1.0.0'
    return config
  }
  function renderPanel() {
    for (const id of ['preview', 'source']) {
      const on = view.tab === id
      const tab = $('#g-tab-' + id)
      tab.setAttribute('aria-selected', on)
      tab.tabIndex = on ? 0 : -1
      $('#g-' + id).hidden = !on || view.collapsed
    }
    $('.g-panel').toggleAttribute('data-collapsed', view.collapsed)
    paint('#g-collapse', icon('down', 18), String(view.collapsed) + c.lang)
    const toggle = $('#g-collapse')
    toggle.setAttribute('aria-expanded', !view.collapsed)
    toggle.setAttribute('aria-label', view.collapsed ? t('show') : t('hide'))
    toggle.title = view.collapsed ? t('show') : t('hide')
    const { themeIds, defaultThemeId } = c.config
    // Thirty dots would push everything else away, so the bar shows a few and the switcher all.
    const listed = [...new Set([c.shownTheme, defaultThemeId, ...themeIds])].slice(0, 5)
    const showcase = c.config.selectedComponents.length + c.config.selectedIcons.length + c.config.selectedBadges.length > 0
    if (!showcase) view.page = 'home'
    paint('#g-preview-bar', `<div class="g-dots" role="group" aria-label="${t('previewTheme')}">${listed.map((id) => {
      const x = themeOf(id)
      return `<button type="button" data-g="look-theme" data-id="${id}" aria-pressed="${id === c.shownTheme}" aria-label="${x.name}" title="${x.name}"><i style="background:linear-gradient(135deg,${x.colors.canvas} 50%,${x.colors.accent} 50%)"></i></button>`
    }).join('')}</div><p class="g-hint" role="status">${t('previewing', themeOf(c.shownTheme))}${c.shownTheme === defaultThemeId ? '' : ' · ' + t('defaultIs', themeOf(defaultThemeId))}</p>
    <div class="segment g-pages" role="radiogroup" aria-label="${t('page')}" ${showcase ? '' : 'hidden'}>${['home', 'library'].map((id) => `<label><input type="radio" name="page" value="${id}" ${view.page === id ? 'checked' : ''}><span>${t('page_' + id)}</span></label>`).join('')}</div>
    <div class="g-devices" role="group" aria-label="${t('device')}">${Object.keys(DEVICES).map((id) => `<button type="button" class="ib" data-g="device" data-id="${id}" aria-pressed="${view.device === id}" aria-label="${t(id)}" title="${t(id)}">${icon(id === 'phone' ? 'mobile' : 'desktop', 18)}</button>`).join('')}<button type="button" class="ib" data-g="look" data-id="" aria-label="${t('expand')}" title="${t('expand')}">${icon('expand', 18)}</button></div>`)
    schedulePreview()
    if (view.tab === 'source') renderSource()
  }
  function schedulePreview() {
    const x = previewConfig()
    const key = JSON.stringify([view.page, x.name, x.themeIds.length > 1 && x.themeIds, ...(view.page === 'home' ? [x.templateId] : [x.selectedComponents, x.selectedIcons, x.iconSize, x.iconStroke, x.iconColor, x.selectedBadges, x.badgeOptions])])
    if (key === previewKey) return frame?.contentWindow?.postMessage({ previewTheme: c.shownTheme }, '*')
    const first = !previewKey
    previewKey = key
    clearTimeout(previewTimer)
    previewTimer = setTimeout(async () => {
      try {
        const html = await renderPreview(x, { themeId: c.shownTheme, page: view.page, extra: site.wheelBridge() })
        if (gone || key !== previewKey) return
        const next = newFrame(html, t('s8') + ': ' + TEMPLATES[x.templateId].name)
        const old = [...$('.g-stage').children]
        // The old page stays visible until the new one has loaded. A new element also keeps
        // preview updates out of the browser history.
        next.addEventListener('load', () => {
          old.forEach((el) => el.remove())
          next.contentWindow?.postMessage({ previewTheme: c.shownTheme }, '*')
        }, { once: true })
        frame = next
        $('.g-stage').append(next)
        fit()
      } catch (error) {
        // A configuration error is already shown next to its field.
        if (error.errors || gone) return
        console.error(error)
        toast(t('previewFailed'))
      }
    }, first ? 0 : 250)
  }

  // Thumbnails are the real designs. They run only while they are on the screen, a few at a time.
  const waiting = new Set()
  let drawing = 0
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) waiting.add(target)
      else {
        waiting.delete(target)
        target.replaceChildren()
      }
    }
    drawThumbnails()
  }, { rootMargin: '60px' })
  function watchThumbnails() {
    near.disconnect()
    waiting.clear()
    main.querySelectorAll('[data-thumb]').forEach((el) => near.observe(el))
  }
  async function drawThumbnails() {
    if (drawing >= 2) return
    const [el] = waiting
    if (!el) return
    waiting.delete(el)
    drawing++
    const id = el.dataset.thumb
    const html = await renderItem(TEMPLATES[id] || COMPONENTS[id], c.shownTheme)
    if (!gone && el.isConnected) {
      const thumb = newFrame(html, '')
      thumb.inert = true
      thumb.tabIndex = -1
      thumb.setAttribute('aria-hidden', 'true')
      const loaded = new Promise((done) => {
        thumb.onload = done
        setTimeout(done, 1500)
      })
      el.replaceChildren(thumb)
      await loaded
    }
    drawing--
    if (!gone) drawThumbnails()
  }

  // ----- Files -----
  let runs = 0
  let files = null
  let filesKey = ''
  async function refreshFiles() {
    const key = JSON.stringify(c.config)
    if (key === filesKey) return files
    const run = ++runs
    if (c.errors.length) {
      filesKey = key
      return (files = null)
    }
    const result = await generateProject(c.config)
    if (run === runs) {
      filesKey = key
      files = result
    }
    return result
  }
  let filesTimer
  function scheduleFiles() {
    clearTimeout(filesTimer)
    filesTimer = setTimeout(async () => {
      try {
        await refreshFiles()
      } catch (error) {
        // For example an icon name from a link that the library does not have.
        c.errors = error.errors || []
        files = null
        if (!error.errors) console.error(error)
      }
      if (gone) return
      renderBar()
      if (view.tab === 'source') renderSource()
    }, 200)
  }
  function renderSource() {
    if (!files) {
      paint('#g-tree', '')
      paint('#g-file', `<p class="g-none">${t(c.errors.length ? 'fixFirst' : 'generating')}</p>`)
      return
    }
    const list = files.files
    const file = list.find((f) => f.path === view.path) || list.find((f) => new RegExp(`/${TEMPLATES[c.config.templateId].component}\\.(tsx|jsx|vue|svelte|astro|razor|java|ts)$`).test(f.path)) || list.find((f) => /(^|\/)(index\.html|main\.dart)$/.test(f.path))
    if (view.path !== file.path) {
      view.path = file.path
      // Shows where the file is.
      const folders = file.path.split('/').slice(0, -1)
      folders.forEach((_, i) => view.open.add(folders.slice(0, i + 1).join('/')))
    }
    paint('#g-tree', `<h3>${t('files')} <small>${list.length}</small></h3>` + tree(list, { open: view.open, selected: view.path, icon, esc }))
    paint('#g-file', source(file, { t, icon, esc }), file.path + '\0' + file.content + c.lang)
  }
  function renderBar() {
    const n = c.errors.length
    const text = n ? t('problems', { n }) : files ? t('summary', { n: files.files.length, size: totalSize(files.files) }) : t('generating')
    paint('#g-bar', `<div><b>${esc(c.config.name || '…')}</b><span role="status" ${n ? 'class="g-bad"' : ''}>${text}</span></div>
      <button type="button" class="ib" data-g="reset" aria-label="${t('reset')}" title="${t('reset')}">${icon('reset', 18)}</button>
      <button type="button" class="ib" data-g="share" aria-label="${t('share')}" title="${t('share')}">${icon('share', 18)}</button>
      <button type="button" class="pill pill-main" data-g="zip" ${view.busy ? 'aria-busy="true" aria-disabled="true"' : ''}>${icon('download', 18)}${view.busy ? t('generating') : t('generate')}</button>`)
  }

  // ----- Changes -----
  let saveTimer
  function change(patch) {
    c.config = { ...c.config, ...patch }
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => storage.store(c.config), 300)
    // An edited configuration no longer matches the link, and a reload must not undo the edit.
    if (location.hash.includes('?')) {
      history.replaceState(history.state, '', '#/generator')
      dispatchEvent(new Event('filterchange'))
    }
    render()
    scheduleFiles()
  }
  function replace(config) {
    c.reload = (c.reload || 0) + 1
    c.lookTheme = null
    change(config)
  }
  function setIcons(selectedIcons) {
    const badgeOptions = Object.fromEntries(Object.entries(c.config.badgeOptions).map(([id, o]) => [id, selectedIcons.includes(o.icon) ? o : { ...o, icon: '' }]))
    change({ selectedIcons, badgeOptions })
  }
  const toggle = (list, id, on = !list.includes(id)) => (on ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id))
  // The home page of the preview is the only one that shows the template.
  function pickTemplate(id) {
    view.page = 'home'
    change({ templateId: id })
  }

  // ----- Downloads -----
  function saveFile(name, bytes, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  async function download(make, single) {
    if (view.busy) return
    view.busy = true
    renderBar()
    try {
      const result = await make()
      const name = single ? `${single}.svg` : result.metadata.root + '.zip'
      if (single) saveFile(name, result.files.find((f) => f.path.endsWith('.svg')).content, 'image/svg+xml')
      else saveFile(name, buildZip(result.metadata.root, result.files), 'application/zip')
      toast(t('done_zip', { file: name }))
    } catch (error) {
      console.error(error)
      toast(t('failed'))
    }
    view.busy = false
    if (!gone) renderBar()
  }
  function firstProblem() {
    const field = c.errors[0].field
    const target = $(`[name="${field}"]`) || $({ selectedComponents: '#g-s3', selectedIcons: '#g-s5', iconColor: '#g-s5', selectedBadges: '#g-s6', themeIds: '#g-s4', defaultThemeId: '#g-s4' }[field] || '#g-s7')
    target.scrollIntoView({ block: 'center' })
    target.focus({ preventScroll: true })
  }
  // The separate downloads do not depend on the project name being valid.
  const kitConfig = (change) => ({ ...previewConfig(change), framework: c.config.framework })

  // ----- Dialogs -----
  function openModal(html, label, cls = '') {
    modal.className = cls
    modal.innerHTML = html
    modal.onclick = onClick
    modal.oninput = onInput
    modal.onkeydown = onDialogKey
    modal.addEventListener('close', () => {
      modal.oninput = null
      c.depQuery = ''
    }, { once: true })
    openDialog(modal, label)
  }
  function dependencyDialog() {
    openModal(`<div class="g-dialog"><div class="toolbar"><h2>${t('addDeps')}</h2><button type="button" class="ib" data-do="close" aria-label="${t('close')}">${icon('close')}</button></div>
      <div class="flex items-center gap-2">${icon('search', 18)}<input type="search" name="depQuery" class="grow py-3 bg-transparent" aria-label="${t('searchDeps')}" placeholder="${t('searchDeps')}" autocomplete="off"></div>
      <div class="g-dep-list" id="g-dep-list"></div><div id="g-dep-foot"></div></div>`, t('addDeps'), 'g-modal')
    renderDialog()
    $('[name=depQuery]', modal).focus()
  }
  function renderDialog() {
    const list = $('#g-dep-list', modal)
    if (!list) return
    if (list.dataset.key !== c.depQuery || !list.childElementCount) {
      list.innerHTML = ui.dependencyList(c)
      list.dataset.key = c.depQuery
    }
    list.querySelectorAll('input').forEach((x) => (x.checked = c.config.deps.includes(x.value)))
    $('#g-dep-foot', modal).innerHTML = `${ui.conflicts(c)}<div class="toolbar"><span role="status">${t('chosenDeps', { n: c.config.deps.length })}</span><button type="button" class="pill pill-main" data-do="close">${t('done')}</button></div>`
  }
  function onDialogKey(event) {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !$('#g-dep-list', modal)) return
    const boxes = [...modal.querySelectorAll('#g-dep-list input')]
    const at = boxes.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1)
    event.preventDefault()
    ;(boxes[at] || (at < 0 ? $('[name=depQuery]', modal) : boxes.at(-1)))?.focus()
  }
  // Without an ID the dialog shows the current preview.
  async function lookDialog(id) {
    const item = TEMPLATES[id] || COMPONENTS[id]
    const html = item ? await renderItem(item, c.shownTheme) : await renderPreview(previewConfig(), { themeId: c.shownTheme, page: view.page })
    if (gone) return
    const name = item ? item.name : t('page_' + view.page)
    const used = !item || c.config.templateId === id || c.config.selectedComponents.includes(id)
    openModal(`<div class="toolbar p-2"><h2 class="font-semibold">${esc(name)}</h2><div class="flex gap-2">${used ? '' : `<button type="button" class="chip" data-g="use" data-id="${id}">${icon('check', 16)}${t(TEMPLATES[id] ? 'use' : 'useComponent')}</button>`}<button type="button" class="ib" data-do="close" aria-label="${t('close')}">${icon('close')}</button></div></div>`, t('previewTemplate', { name }), 'expanded')
    modal.append(newFrame(html, name, { cls: 'live' }))
  }

  // ----- Events -----
  const actions = {
    slug: (id) => { $('[name=name]').value = id; change({ name: id }); $('[name=name]').focus() },
    preset(id) {
      const { config } = PRESETS.find((p) => p.id === id)
      replace({ ...defaultConfig(config.framework), ...config })
    },
    look: lookDialog,
    use(id) {
      modal.close()
      if (TEMPLATES[id]) pickTemplate(id)
      else change({ selectedComponents: toggle(c.config.selectedComponents, id, true) })
      $(`#g-form [value="${id}"], .g-form [value="${id}"]`)?.focus({ preventScroll: true })
    },
    all(kind) {
      const { selectedComponents, selectedIcons } = c.config
      const join = (list, more) => [...new Set([...list, ...more])]
      if (kind === 'component') change({ selectedComponents: join(selectedComponents, ui.findItems(c, kind).map((x) => x.id)) })
      if (kind === 'icon') setIcons(join(selectedIcons, ui.findIcons(c).map((x) => x.name)))
      if (kind === 'theme') change({ themeIds: [...THEME_IDS] })
      if (kind === 'badge') change({ selectedBadges: BADGES.map((b) => b.id) })
    },
    none(kind) {
      if (kind === 'component') change({ selectedComponents: [] })
      if (kind === 'icon') setIcons([])
      // A project always has one theme, so the default one stays.
      if (kind === 'theme') change({ themeIds: [c.config.defaultThemeId] })
      if (kind === 'badge') change({ selectedBadges: [] })
    },
    'all-icons': () => { c.allIcons = !c.allIcons; render() },
    'look-theme': (id) => { c.lookTheme = id; render() },
    'default-theme': (id) => { c.lookTheme = null; change({ defaultThemeId: id }) },
    icon: (id) => setIcons(toggle(c.config.selectedIcons, id)),
    svg: (id) => download(() => generateIcons(kitConfig({ selectedIcons: [id], selectedBadges: [], badgeOptions: {} })), id),
    'get-icons': () => download(() => generateIcons(kitConfig({ selectedBadges: [], badgeOptions: {} })), c.config.selectedIcons.length === 1 && c.config.selectedIcons[0]),
    'get-badges': () => download(() => generateBadges(kitConfig())),
    deps: dependencyDialog,
    drop: (id) => change({ deps: toggle(c.config.deps, id, false) }),
    fix(id) {
      let { deps } = c.config
      for (const step of JSON.parse(id)) deps = toggle(deps, step.add || step.remove, !!step.add)
      change({ deps })
    },
    tab: (id) => { view.tab = id; view.collapsed = false; renderPanel() },
    collapse: () => { view.collapsed = !view.collapsed; renderPanel() },
    device: (id) => { view.device = id; $('.g-stage').dataset.size = id; renderPanel(); fit() },
    folder: (id) => { view.open.has(id) ? view.open.delete(id) : view.open.add(id); renderSource() },
    file: (id) => { view.path = id; renderSource(); $('.g-code').scrollTo(0, 0) },
    'copy-file': () => copy(files.files.find((f) => f.path === view.path).content, t('copied', { name: view.path })),
    share: () => copy(location.href.split('#')[0] + '#/generator?' + toParams(c.config), t('linkCopied')),
    async reset() {
      if (!(await site.ask(t('resetAsk'), { detail: t('resetDetail'), yes: t('reset'), no: t('cancel'), danger: true }))) return
      storage.clear()
      replace(defaultConfig())
      toast(t('wasReset'))
    },
    zip() {
      if (view.busy) return
      if (c.errors.length) return firstProblem()
      download(() => generateProject(c.config))
    },
  }
  function onClick(event) {
    const button = event.target.closest('[data-g]')
    if (button && !button.disabled) actions[button.dataset.g](button.dataset.id)
  }
  function onInput({ target }) {
    const { name, value, checked } = target
    if (['name', 'description', 'author', 'projectVersion'].includes(name)) change({ [name]: value })
    else if (name === 'framework') change(keepDeps(switchFramework(c.config, value)))
    else if (['language', 'packageManager', 'version'].includes(name)) change({ [name]: value })
    else if (name === 'templateId') pickTemplate(value)
    else if (name === 'selectedComponents') change({ selectedComponents: toggle(c.config.selectedComponents, value, checked) })
    else if (/^(find|group|only)\./.test(name)) {
      const [what, kind] = name.split('.')
      c.pick[kind][{ find: 'query', group: 'category', only: 'only' }[what]] = what === 'only' ? checked : value
      renderPicker(kind)
    } else if (name === 'page') {
      view.page = value
      renderPanel()
    } else if (name === 'themeIds') toggleTheme(value, checked, target)
    else if (name === 'iconQuery' || name === 'iconCategory') {
      c[name] = value
      renderIcons()
    } else if (name === 'iconSize' || name === 'iconStroke') change({ [name]: Number(value) })
    else if (name === 'iconColor') change({ iconColor: value === 'custom' ? '#7c3aed' : value })
    else if (name === 'iconCustom') change({ iconColor: value })
    else if (name === 'selectedBadges') change({ selectedBadges: BADGES.map((b) => b.id).filter((id) => (id === value ? checked : c.config.selectedBadges.includes(id))) })
    else if (name.startsWith('badge.')) {
      const [, id, key] = name.split('.')
      change({ badgeOptions: { ...c.config.badgeOptions, [id]: { ...c.config.badgeOptions[id], [key]: value } } })
    } else if (name === 'deps') change({ deps: toggle(c.config.deps, value, checked) })
    else if (name === 'depQuery') {
      c.depQuery = value
      renderDialog()
    } else if (name === 'lang') {
      c.lang = value
      t = c.t = translator(value)
      writeUi({ lang: value })
      skeleton()
      render()
      $(`[name=lang][value=${value}]`).focus({ preventScroll: true })
    }
  }
  // Packages of another framework are dropped, unless there is a direct counterpart.
  function keepDeps(config) {
    const allowed = dependenciesOf(config.framework)
    const pairs = { 'react-router': 'vue-router', 'vue-router': 'react-router', zustand: 'pinia', redux: 'pinia', pinia: 'zustand' }
    return { ...config, deps: [...new Set(config.deps.map((id) => (allowed.includes(id) ? id : pairs[id])).filter((id) => allowed.includes(id)))] }
  }
  function toggleTheme(id, on, target) {
    const themeIds = toggle(c.config.themeIds, id, on)
    if (!themeIds.length) {
      target.checked = true
      return toast(t('lastTheme'))
    }
    if (on) c.lookTheme = id
    else if (c.lookTheme === id) c.lookTheme = null
    change({ themeIds, defaultThemeId: themeIds.includes(c.config.defaultThemeId) ? c.config.defaultThemeId : themeIds[0] })
  }
  function onKey(event) {
    if (event.target.matches('[role=tab]') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      actions.tab(view.tab === 'preview' ? 'source' : 'preview')
      $('#g-tab-' + view.tab).focus()
    }
    if (event.key === 'Enter' && event.target.matches('.g-form input')) event.preventDefault()
  }
  // The switcher inside the preview reports its choice, so both sides show the same theme.
  function onMessage({ data, source: from }) {
    if (!frame || from !== frame.contentWindow || typeof data?.previewTheme !== 'string') return
    if (!THEME_IDS.includes(data.previewTheme) || data.previewTheme === c.shownTheme) return
    c.lookTheme = data.previewTheme
    render()
  }

  main.onclick = onClick
  main.oninput = onInput
  main.addEventListener('keydown', onKey)
  addEventListener('message', onMessage)
  skeleton()
  render()
  scheduleFiles()
  if (shared?.config) storage.store(c.config)

  return () => {
    gone = true
    clearTimeout(previewTimer)
    clearTimeout(filesTimer)
    clearTimeout(saveTimer)
    storage.store(c.config)
    fitter.disconnect()
    near.disconnect()
    main.removeEventListener('keydown', onKey)
    removeEventListener('message', onMessage)
    main.removeAttribute('lang')
  }
}

function readUi() {
  try {
    return JSON.parse(localStorage.getItem(UI_KEY)) || {}
  } catch {
    return {}
  }
}
function writeUi(value) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(value))
  } catch {}
}
