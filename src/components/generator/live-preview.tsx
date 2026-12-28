import { useEffect, useEffectEvent, useRef } from 'react'
import { TEMPLATES } from '../../generator/catalog/library'
import { THEME_IDS } from '../../generator/catalog/themes'
import { ConfigError, renderPreview } from '../../generator/core/generate'
import { validate } from '../../generator/core/validate'
import type { Config, Problem } from '../../generator/types'
import { SANDBOX } from '../../lib/document'
import { toast } from '../../lib/feedback'
import { wheelBridge } from '../../lib/scroll'
import { useGenerator } from './context'

export type PreviewPage = 'home' | 'library'
export const DEVICES = { desktop: 1280, phone: 390 }
export type Device = keyof typeof DEVICES

// A preview never needs a valid name or version, so a half-typed field does not blank it.
export function previewConfig(input: Config, errors: Problem[]): Config {
  const config = validate(input).config ?? input
  const named = config.name && !errors.some((e) => e.field === 'name')
  return { ...config, name: named ? config.name : 'my-awesome-app', projectVersion: '1.0.0' }
}
export function LivePreview({ page, device }: { page: PreviewPage; device: Device }) {
  const { config, errors, t, shownTheme, showTheme } = useGenerator()
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const x = previewConfig(config, errors)
  // Only what the page shows. A theme change is a message to the running page instead.
  const key = JSON.stringify([
    page, x.name, x.themeIds.length > 1 && x.themeIds,
    ...(page === 'home' ? [x.templateId] : [x.selectedComponents, x.selectedIcons, x.iconSize, x.iconStroke, x.iconColor, x.selectedBadges, x.badgeOptions]),
  ])
  const sendTheme = useEffectEvent(() => frame.current?.contentWindow?.postMessage({ previewTheme: shownTheme }, '*'))
  const fit = useEffectEvent(() => {
    const { clientWidth, clientHeight, children } = stage.current!
    const width = DEVICES[device]
    const scale = Math.min(1, clientWidth / width)
    for (const el of children as HTMLCollectionOf<HTMLElement>)
      Object.assign(el.style, { width: width + 'px', height: clientHeight / scale + 'px', transform: `scale(${scale})`, left: Math.max(0, (clientWidth - width * scale) / 2) + 'px' })
  })
  const draw = useEffectEvent(async (current: () => boolean) => {
    try {
      const html = await renderPreview(x, { themeId: shownTheme, page, extra: wheelBridge() })
      if (!current()) return
      const old = [...stage.current!.children]
      const next = document.createElement('iframe')
      next.setAttribute('sandbox', SANDBOX)
      next.referrerPolicy = 'no-referrer'
      next.title = `${t('s8')}: ${TEMPLATES[x.templateId].name}`
      next.srcdoc = html
      // The old page stays visible until the new one has loaded. A new element also keeps preview
      // updates out of the browser history.
      next.addEventListener(
        'load',
        () => {
          old.forEach((el) => el.remove())
          sendTheme()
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
  useEffect(() => sendTheme(), [shownTheme])
  useEffect(() => {
    const sizes = new ResizeObserver(() => fit())
    sizes.observe(stage.current!)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => fit(), [device])
  // The switcher inside the preview reports its choice, so both sides show the same theme.
  const receive = useEffectEvent(({ data, source }: MessageEvent) => {
    const theme: unknown = data?.previewTheme
    if (!frame.current || source !== frame.current.contentWindow || typeof theme !== 'string') return
    if (THEME_IDS.includes(theme) && theme !== shownTheme) showTheme(theme)
  })
  useEffect(() => {
    const listen = (e: MessageEvent) => receive(e)
    addEventListener('message', listen)
    return () => removeEventListener('message', listen)
  }, [])
  return <div className="g-stage" data-size={device} ref={stage} />
}
