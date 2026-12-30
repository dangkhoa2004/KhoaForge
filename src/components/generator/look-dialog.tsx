import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { TEMPLATES } from '../../generator/catalog/library'
import { renderItem, renderPreview } from '../../generator/core/generate'
import { itemOf } from '../../generator/search'
import { SANDBOX } from '../../lib/document'
import { toast } from '../../lib/feedback'
import { Icon } from '../icon'
import { closeModal, Modal } from '../modal'
import { useGenerator } from './context'
import { previewConfig, type PreviewPage } from './live-preview'

interface LookDialogProps {
  // An empty ID shows the page of the live preview.
  id: string
  // Whether the component is for the page that is being built, which has this place in the list.
  block?: boolean
  index: number
  page: PreviewPage
  onUse: (id: string) => void
  onClose: () => void
}
export function LookDialog({ id, block, index, page: first, onUse, onClose }: LookDialogProps) {
  const [page, setPage] = useState(first)
  const frame = useRef<HTMLIFrameElement>(null)
  const { config, errors, t, shownTheme, theme } = useGenerator()
  const [html, setHtml] = useState('')
  const item = itemOf(id)
  // The dialog covers the form, so only a link of the menu changes its content.
  const make = useEffectEvent(() => (item ? renderItem(item, theme) : renderPreview(previewConfig(config, errors), { themeId: shownTheme, page })))
  const failed = useEffectEvent(() => toast(t('previewFailed')))
  const follow = useEffectEvent(({ data, source }: MessageEvent) => {
    if (item || source !== frame.current?.contentWindow) return
    // The menu of the page, or a link inside a library item.
    const next = typeof data?.previewPath === 'string' ? config.pages.findIndex((p) => '/' + p.path === data.previewPath) : data?.previewPage
    if (config.pages[next]) setPage(next)
  })
  useEffect(() => {
    const listen = (e: MessageEvent) => follow(e)
    addEventListener('message', listen)
    return () => removeEventListener('message', listen)
  }, [])
  useEffect(() => {
    let open = true
    make().then(
      (text) => open && setHtml(text),
      () => open && failed(),
    )
    return () => {
      open = false
    }
  }, [page])
  const name = item?.name ?? (page === 'library' ? t('page_library') : config.pages[page].name)
  const used = !item || config.pages[index].templateId === id || (block ? config.pages[index].blocks : config.selectedComponents).includes(id)
  return (
    <Modal label={t('previewTemplate', { name })} className="expanded" onClose={onClose}>
      <div className="toolbar p-2">
        <h2 className="font-semibold">{name}</h2>
        <div className="flex gap-2">
          {!used && (
            <button type="button" className="chip pill-main" data-g="use" data-id={id} onClick={() => onUse(id)}>
              <Icon name="check" size={16} />
              {t(id in TEMPLATES ? 'use' : 'useComponent')}
            </button>
          )}
          <button type="button" className="ib" data-do="close" aria-label={t('close')} onClick={closeModal}>
            <Icon name="close" />
          </button>
        </div>
      </div>
      {html && <iframe ref={frame} className="live" title={name} sandbox={SANDBOX} referrerPolicy="no-referrer" srcDoc={html} />}
    </Modal>
  )
}
