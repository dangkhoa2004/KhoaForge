import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { themesOf } from '../../generator/catalog/themes'
import { currentText, describePick, inScript, markupValue, originalText, slotsOf } from '../../generator/core/edits'
import { ConfigError, renderPreview } from '../../generator/core/generate'
import { validate } from '../../generator/core/validate'
import { ownThemesCss } from '../../generator/generators/styles'
import { itemOf } from '../../generator/search'
import type { Config, Problem, SiteLanguage } from '../../generator/types'
import { SANDBOX } from '../../lib/document'
import { toast } from '../../lib/feedback'
import { wheelBridge } from '../../lib/scroll'
import { useGenerator } from './context'
import type { Picked } from './edit-bar'

// A page by its place in the list, or the library page.
export type PreviewPage = number | 'library'
export const DEVICES = { desktop: 1280, phone: 390 }
export type Device = keyof typeof DEVICES

// A preview never needs a valid name or version, so a half-typed field does not blank it.
export function previewConfig(input: Config, errors: Problem[]): Config {
  const config = validate(input).config ?? input
  const named = config.name && !errors.some((e) => e.field === 'name')
  return { ...config, name: named ? config.name : 'my-awesome-app', projectVersion: '1.0.0' }
}
const itemsOn = (config: Config, page: PreviewPage) => (page === 'library' ? config.selectedComponents : config.pages[page].templateId ? [config.pages[page].templateId] : config.pages[page].blocks)
// The edited texts that the running page can show without starting again, by item and key.
function liveTexts(config: Config, page: PreviewPage, language: SiteLanguage) {
  const found = new Map<string, string>()
  for (const id of itemsOn(config, page)) {
    const item = config.edits[id] && itemOf(id)
    if (!item) continue
    for (const [key, text] of Object.entries(config.edits[id].texts?.[language] ?? {})) if (!inScript(slotsOf(item), key)) found.set(id + ' ' + key, markupValue(text))
  }
  return found
}
// Everything about the edits that needs a new page.
function fixedEdits(config: Config, page: PreviewPage, language: SiteLanguage) {
  return itemsOn(config, page).map((id) => {
    const { texts = {}, links, pictures } = config.edits[id] ?? {}
    const item = itemOf(id)
    return [links, pictures, item && Object.entries(texts[language] ?? {}).filter(([key]) => inScript(slotsOf(item), key))]
  })
}

export interface PreviewHandle {
  step: (by: 1 | -1) => void
}
interface LivePreviewProps {
  page: PreviewPage
  device: Device
  // The language of the content, not of the Generator.
  language: SiteLanguage
  editing: boolean
  picked: Picked | null
  onPage: (page: PreviewPage) => void
  onPick: (picked: Picked) => void
  onKey: (key: 'undo' | 'redo' | 'close') => void
  ref: Ref<PreviewHandle>
}
export function LivePreview({ page, device, language, editing, picked, onPage, onPick, onKey, ref }: LivePreviewProps) {
  const { config, errors, t, shownTheme, theme, showTheme } = useGenerator()
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const x = previewConfig(config, errors)
  // The texts that the frame shows, how often it had to start again, and where it was scrolled to.
  const sent = useRef(new Map<string, string>())
  const [starts, setStarts] = useState(0)
  const scrolled = useRef({ design: '', top: 0 })
  const design = JSON.stringify([page, itemsOn(x, page)])
  const texts = liveTexts(x, page, language)
  // Only what the page shows. A theme change is a message to the running page instead.
  const key = JSON.stringify([
    page, x.name, x.themeIds.length > 1 && themesOf(x).map((own) => own.name + own.id),
    x.pages.length > 1 && x.pages.map((p) => [p.name, p.translation, p.path]),
    language, starts, fixedEdits(x, page, language),
    ...(page !== 'library' ? [x.pages[page].templateId || x.pages[page].blocks] : [x.selectedComponents, x.selectedIcons, x.iconSize, x.iconStroke, x.iconColor, x.selectedBadges, x.badgeOptions, x.selectedLogos]),
  ])
  const send = (message: object) => frame.current?.contentWindow?.postMessage(message, '*')
  const sendTheme = useEffectEvent(() => send({ previewTheme: shownTheme, ownThemes: ownThemesCss(config.customThemes) }))
  const sendTexts = useEffectEvent(() => {
    const changed = [...new Set([...sent.current.keys(), ...texts.keys()])].filter((id) => sent.current.get(id) !== texts.get(id))
    sent.current = texts
    if (!changed.length) return
    send({
      previewTexts: changed.map((id) => {
        const [item, key] = id.split(' ')
        return { item, key, text: texts.get(id) ?? originalText(slotsOf(itemOf(item)!), key) }
      }),
    })
  })
  const sendEditing = useEffectEvent(() => send({ previewEdit: editing, ...(!picked && { previewUnpick: true }) }))
  // After a new start, the same part is marked and the page is where it was.
  const restore = useEffectEvent(() => {
    const item = picked && itemOf(picked.item)
    const key = picked?.keys[0] ?? null
    send({
      ...(scrolled.current.design === design && { previewScrollTo: scrolled.current.top }),
      ...(item && { previewPicked: { item: item.id, key, element: picked.element, text: key?.[0] === 's' ? currentText(x.edits[item.id] ?? {}, slotsOf(item), language, key) : '' } }),
    })
  })
  useImperativeHandle(ref, () => ({ step: (by) => send({ previewStep: by }) }))
  const fit = useEffectEvent(() => {
    const { clientWidth, clientHeight, children } = stage.current!
    const width = DEVICES[device]
    const scale = Math.min(1, clientWidth / width)
    for (const el of children as HTMLCollectionOf<HTMLElement>)
      Object.assign(el.style, { width: width + 'px', height: clientHeight / scale + 'px', transform: `scale(${scale})`, left: Math.max(0, (clientWidth - width * scale) / 2) + 'px' })
  })
  const draw = useEffectEvent(async (current: () => boolean) => {
    try {
      const drawn = texts
      const html = await renderPreview(x, { themeId: shownTheme, page, language, edit: true, extra: wheelBridge() })
      if (!current()) return
      const old = [...stage.current!.children]
      const next = document.createElement('iframe')
      next.setAttribute('sandbox', SANDBOX)
      next.referrerPolicy = 'no-referrer'
      next.title = `${t('s8')}: ${page === 'library' ? t('page_library') : x.pages[page].name}`
      next.srcdoc = html
      // The old page stays visible until the new one has loaded. A new element also keeps preview
      // updates out of the browser history.
      next.addEventListener(
        'load',
        () => {
          old.forEach((el) => el.remove())
          sent.current = drawn
          sendTheme()
          sendEditing()
          sendTexts()
          restore()
        },
        { once: true },
      )
      frame.current = next
      stage.current!.append(next)
      fit()
    } catch (error) {
      // A configuration error is already shown next to its field.
      if (error instanceof ConfigError || !current()) return
      console.error(error)
      toast(t('previewFailed'))
    }
  })
  useEffect(() => {
    let current = true
    const timer = setTimeout(() => draw(() => current), frame.current ? 250 : 0)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [key])
  useEffect(() => sendTheme(), [shownTheme, theme])
  useEffect(() => sendEditing(), [editing, picked])
  useEffect(() => sendTexts(), [config.edits, language])
  useEffect(() => {
    const sizes = new ResizeObserver(() => fit())
    sizes.observe(stage.current!)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => fit(), [device])
  // The switcher inside the preview reports its choice, so both sides show the same theme.
  const receive = useEffectEvent(({ data, source }: MessageEvent) => {
    if (!frame.current || source !== frame.current.contentWindow) return
    const next: unknown = data?.previewTheme
    if (typeof next === 'string' && config.themeIds.includes(next) && next !== shownTheme) showTheme(next)
    // A link of the menu.
    const wanted: unknown = data?.previewPage
    if (typeof wanted === 'number' && config.pages[wanted]) onPage(wanted)
    // A button or a link inside a library item.
    const path: unknown = data?.previewPath
    const target = x.pages.findIndex((p) => '/' + p.path === path)
    if (typeof path === 'string' && target >= 0) onPage(target)
    if (typeof data?.previewLink === 'string') toast(t('opensLink', { url: data.previewLink.slice(0, 120) }))
    if (typeof data?.previewScroll === 'number') scrolled.current = { design, top: data.previewScroll }
    if (data?.previewStale === true) setStarts(starts + 1)
    if (['undo', 'redo', 'close'].includes(data?.previewKey)) onKey(data.previewKey)
    const pick = data?.previewPick
    const item = pick && itemsOn(x, page).includes(pick.item) ? itemOf(pick.item) : undefined
    if (editing && item) {
      const found = {
        item: item.id,
        key: typeof pick.key === 'string' && /^p?\d+$/.test(pick.key) ? pick.key : null,
        text: String(pick.text ?? ''),
        element: Number.isInteger(pick.element) ? pick.element : -1,
        made: pick.made === true,
      }
      onPick({ item: item.id, element: found.element, clicked: pick.clicked === true, ...describePick(found, item, x.edits[item.id] ?? {}, language) })
    }
  })
  useEffect(() => {
    const listen = (e: MessageEvent) => receive(e)
    addEventListener('message', listen)
    return () => removeEventListener('message', listen)
  }, [])
  return <div className="g-stage" data-size={device} ref={stage} />
}
