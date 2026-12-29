'use client'
import { useCallback, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { TEMPLATES } from '../../generator/catalog/library'
import { PRESETS } from '../../generator/catalog/presets'
import { themeOf } from '../../generator/catalog/themes'
import { check, generateBadges, generateIcons, generateProject } from '../../generator/core/generate'
import { fromParams, toParams } from '../../generator/core/share'
import * as storage from '../../generator/core/storage'
import { defaultConfig, validate } from '../../generator/core/validate'
import { buildZip } from '../../generator/core/zip'
import { totalSize } from '../../generator/file-tree'
import { LANGUAGES, translator, type Lang } from '../../generator/i18n'
import { toggle } from '../../generator/search'
import type { Config, Page, Project, ProjectFile } from '../../generator/types'
import { saveFile } from '../../lib/backup'
import { ask, copy, toast } from '../../lib/feedback'
import { Button, IconButton } from '../button'
import { Entered } from '../entered'
import { BadgeSection } from './badge-section'
import { GeneratorContext, type Change } from './context'
import { DependencySection } from './dependency-section'
import './generator.css'
import { IconSection } from './icon-section'
import { ComponentSection } from './library-section'
import { previewConfig, type PreviewPage } from './live-preview'
import { LookDialog } from './look-dialog'
import { PagesSection } from './pages-section'
import { Panel } from './panel'
import { ProjectSection } from './project-section'
import { ThemeSection } from './theme-section'

const UI_KEY = 'khoaforge:generator-ui'
function readLang(): Lang {
  try {
    return JSON.parse(localStorage.getItem(UI_KEY) ?? 'null')?.lang === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
  }
}
function writeLang(lang: Lang) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify({ lang }))
  } catch {}
}

// A shared configuration follows the #, so names in it never reach the server.
const readLink = () => fromParams(new URLSearchParams(location.hash.slice(1)))
export default function Generator() {
  // Opening another shared link on this page starts over.
  const [visit, setVisit] = useState(0)
  useEffect(() => {
    const listen = () => readLink() && setVisit((n) => n + 1)
    addEventListener('hashchange', listen)
    return () => removeEventListener('hashchange', listen)
  }, [])
  return <Workspace key={visit} />
}
function start(lang: Lang) {
  const shared = readLink()
  const t = translator(lang)
  return {
    // A shared link wins over the stored configuration.
    config: shared?.config ?? storage.load() ?? defaultConfig(),
    notice: !shared ? '' : !shared.config ? t('badLink') : shared.ignored.length ? t('ignored', { ids: shared.ignored.join(', ') }) : '',
  }
}

function Section({ n, title, lead, children }: { n: number; title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="box g-section" id={'g-s' + n} tabIndex={-1} aria-labelledby={'g-h' + n}>
      <h2 id={'g-h' + n}>
        <span>{n}</span>
        {title}
      </h2>
      {lead && <p className="g-lead">{lead}</p>}
      {children}
    </section>
  )
}
const SECTION_OF: Record<string, string> = { pages: 'g-s2', selectedComponents: 'g-s3', selectedIcons: 'g-s5', iconColor: 'g-s5', selectedBadges: 'g-s6', themeIds: 'g-s4', defaultThemeId: 'g-s4' }

function Workspace() {
  const [lang, setLang] = useState(readLang)
  const t = useMemo(() => translator(lang), [lang])
  const [{ config: initial, notice }] = useState(() => start(lang))
  const [config, setConfig] = useState(initial)
  const [lookTheme, showTheme] = useState<string | null>(null)
  const [wantedPage, setPage] = useState<PreviewPage>(0)
  // The page in the form. The library page has none, so the last one stays open there.
  const [edited, setEdited] = useState(0)
  const [looking, setLooking] = useState<{ id: string; block?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const result = useMemo(() => check(config), [config])
  const { errors } = result
  const { files, failed } = useFiles(config, errors.length > 0)
  const badgeOptions = result.config?.badgeOptions ?? {}
  const shownTheme = lookTheme ?? config.defaultThemeId
  const showcase = config.selectedComponents.length + config.selectedIcons.length + config.selectedBadges.length > 0
  const index = Math.min(edited, config.pages.length - 1)
  const page = showcase && wantedPage === 'library' ? 'library' : index
  const theme = useMemo(() => themeOf(shownTheme, config.customThemes), [shownTheme, config.customThemes])

  const change = useCallback<Change>((patch) => {
    // An edited configuration no longer matches the link, and a reload must not undo the edit.
    if (location.hash) history.replaceState(null, '', location.pathname)
    setConfig((c) => ({ ...c, ...(typeof patch === 'function' ? patch(c) : patch) }))
  }, [])
  const look = useCallback((id: string, block?: boolean) => setLooking({ id, block }), [])
  const goTo = useCallback((next: PreviewPage) => {
    setPage(next)
    if (next !== 'library') setEdited(next)
  }, [])
  function replace(next: Config) {
    showTheme(null)
    goTo(0)
    change(next)
  }
  function use(id: string) {
    const design = (patch: (page: Page) => Partial<Page>) => {
      goTo(index)
      change((c) => ({ pages: c.pages.map((p, i) => (i === index ? { ...p, ...patch(p) } : p)) }))
    }
    if (id in TEMPLATES) design(() => ({ templateId: id }))
    else if (looking?.block) design((p) => ({ blocks: toggle(p.blocks, id, true) }))
    else change((c) => ({ selectedComponents: toggle(c.selectedComponents, id, true) }))
    setLooking(null)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.g-form [value="${id}"]`)?.focus({ preventScroll: true }))
  }
  function firstProblem() {
    const { field = '', params } = errors[0]
    // The fields of another page first have to appear.
    if (typeof params?.index === 'number') flushSync(() => goTo(params.index as number))
    const invalid = field === 'pages' ? '#g-pages [aria-invalid=true]' : `.g-form [name="${field}"]`
    const target = document.querySelector<HTMLElement>(invalid) ?? document.getElementById(SECTION_OF[field] ?? 'g-s7')!
    target.scrollIntoView({ block: 'center' })
    target.focus({ preventScroll: true })
  }
  async function reset() {
    if (!(await ask(t('resetAsk'), { detail: t('resetDetail'), yes: t('reset'), no: t('cancel'), danger: true }))) return
    storage.clear()
    replace(defaultConfig())
    toast(t('wasReset'))
  }

  async function download(make: () => Promise<Project>, single?: string) {
    if (busy) return
    setBusy(true)
    try {
      const { files, metadata } = await make()
      const name = single ? single + '.svg' : metadata.root + '.zip'
      const drawing = single && files.find((f) => f.path.endsWith('.svg'))
      saveFile(drawing ? new Blob([drawing.content], { type: 'image/svg+xml' }) : new Blob([buildZip(metadata.root, files)], { type: 'application/zip' }), name)
      toast(t('done_zip', { file: name }))
    } catch (error) {
      console.error(error)
      toast(t('failed'))
    }
    setBusy(false)
  }
  // The separate downloads do not depend on the project name being valid.
  const kit = (change?: Partial<Config>) => previewConfig({ ...config, ...change }, errors)
  const downloadIcons = (single?: string) =>
    download(() => generateIcons(kit({ selectedBadges: [], badgeOptions: {}, ...(single && { selectedIcons: [single] }) })), single)

  const n = errors.length
  const status = n ? t('problems', { n }) : failed ? t('failed') : files ? t('summary', { n: files.length, size: totalSize(files) }) : t('generating')
  return (
    <GeneratorContext
      value={{ lang, t, config, errors, warnings: result.warnings, resolution: result.resolution, badgeOptions, change, shownTheme, theme, showTheme, look }}
    >
      <div className="g-main" lang={lang}>
        <div className="intro g-intro">
          <div>
            <h1 className="display">KhoaForge Generator</h1>
            <p className="text-ink2 mt-3">{t('intro')}</p>
          </div>
          <div className="g-tools">
            <div className="segment" role="radiogroup" aria-label={t('language')}>
              {LANGUAGES.map(([id, name]) => (
                <label lang={id} key={id}>
                  <input
                    type="radio"
                    name="lang"
                    value={id}
                    checked={id === lang}
                    onChange={() => {
                      setLang(id)
                      writeLang(id)
                    }}
                  />
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <p className="g-notice" id="g-notice" role="status" hidden={!notice}>
          {notice}
        </p>
        <div className="g-presets" id="g-presets">
          <span>{t('presets')}</span>
          {PRESETS.map(({ id, name, config }) => (
            <button type="button" className="chip" data-g="preset" data-id={id} key={id} onClick={() => replace(validate({ ...defaultConfig(config.framework), ...config }).config!)}>
              {name}
            </button>
          ))}
        </div>
        <div className="g-layout">
          <form className="g-form" noValidate onSubmit={(e) => e.preventDefault()}>
            <Section n={1} title={t('s1')}>
              <div id="g-project">
                <ProjectSection />
              </div>
            </Section>
            <Section n={2} title={t('s2')} lead={t('s2d')}>
              <PagesSection index={index} onIndex={goTo} />
            </Section>
            <Section n={3} title={t('s3')} lead={t('s3d')}>
              <ComponentSection />
            </Section>
            <Section n={4} title={t('s4')} lead={t('s4d')}>
              <ThemeSection />
            </Section>
            <Section n={5} title={t('s5')} lead={t('s5d')}>
              <IconSection onDownload={downloadIcons} />
            </Section>
            <Section n={6} title={t('s6')} lead={t('s6d')}>
              <BadgeSection onDownload={() => download(() => generateBadges(kit()))} />
            </Section>
            <Section n={7} title={t('s7')} lead={t('s7d')}>
              <DependencySection />
            </Section>
          </form>
          <Panel files={files} page={page} showcase={showcase} onPage={goTo} />
        </div>
        <div className="g-bar" id="g-bar">
          <div>
            <b>{config.name || '…'}</b>
            <span role="status" className={n || failed ? 'g-bad' : undefined}>
              {status}
            </span>
          </div>
          <IconButton icon="reset" size={18} data-g="reset" label={t('reset')} onClick={reset} />
          <IconButton
            icon="share"
            size={18}
            data-g="share"
            label={t('share')}
            onClick={() => copy(`${location.origin}${location.pathname}#${toParams(config)}`, t('linkCopied'))}
          />
          <Button
            icon="download"
            className="pill pill-main"
            data-g="zip"
            aria-busy={busy || undefined}
            aria-disabled={busy || undefined}
            onClick={() => (n ? firstProblem() : download(() => generateProject(config)))}
          >
            {busy ? t('generating') : t('generate')}
          </Button>
        </div>
      </div>
      {looking !== null && <LookDialog {...looking} index={index} page={page} onUse={use} onClose={() => setLooking(null)} />}
      <Entered />
    </GeneratorContext>
  )
}

// The files of the project, a moment after the last change. The configuration is stored as well.
function useFiles(config: Config, invalid: boolean) {
  const [files, setFiles] = useState<ProjectFile[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let current = true
    const timer = setTimeout(async () => {
      storage.store(config)
      let project: Project | null = null
      let broken = false
      try {
        if (!invalid) project = await generateProject(config)
      } catch (error) {
        console.error(error)
        broken = true
      }
      if (!current) return
      setFiles(project?.files ?? null)
      setFailed(broken)
    }, 200)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [config, invalid])
  // Leaving the page right after a change keeps the change.
  const keep = useEffectEvent(() => storage.store(config))
  useEffect(() => () => void keep(), [])
  return { files, failed }
}
