import { useEffect, useState } from 'react'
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
  page: PreviewPage
  onUse: (id: string) => void
  onClose: () => void
}
export function LookDialog({ id, page, onUse, onClose }: LookDialogProps) {
  const { config, errors, t, shownTheme } = useGenerator()
  const [html, setHtml] = useState('')
  const item = itemOf(id)
  // The dialog covers the form, so its content is drawn once.
  const [make] = useState(() => () => (item ? renderItem(item, shownTheme) : renderPreview(previewConfig(config, errors), { themeId: shownTheme, page })))
  useEffect(() => {
    let open = true
    make().then(
      (text) => open && setHtml(text),
      () => open && toast(t('previewFailed')),
    )
    return () => {
      open = false
    }
  }, [make, t])
  const name = item?.name ?? t(`page_${page}`)
  const used = !item || config.templateId === id || config.selectedComponents.includes(id)
  return (
    <Modal label={t('previewTemplate', { name })} className="expanded" onClose={onClose}>
      <div className="toolbar p-2">
        <h2 className="font-semibold">{name}</h2>
        <div className="flex gap-2">
          {!used && (
            <button type="button" className="chip" data-g="use" data-id={id} onClick={() => onUse(id)}>
              <Icon name="check" size={16} />
              {t(id in TEMPLATES ? 'use' : 'useComponent')}
            </button>
          )}
          <button type="button" className="ib" data-do="close" aria-label={t('close')} onClick={closeModal}>
            <Icon name="close" />
          </button>
        </div>
      </div>
      {html && <iframe className="live" title={name} sandbox={SANDBOX} referrerPolicy="no-referrer" srcDoc={html} />}
    </Modal>
  )
}
