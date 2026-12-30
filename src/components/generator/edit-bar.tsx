import { useState } from 'react'
import { currentText, setLink, setPicture, setText, slotsOf, usesPicture } from '../../generator/core/edits'
import { LIMITS, LINK } from '../../generator/core/validate'
import { itemOf } from '../../generator/search'
import type { Config, SiteLanguage } from '../../generator/types'
import { toast } from '../../lib/feedback'
import { pickFile, readPicture } from '../../lib/pictures'
import { Button, IconButton } from '../button'
import { SelectField } from './controls'
import { useGenerator } from './context'

// A part of the preview that was clicked, and what can be changed about it.
export interface Picked {
  item: string
  element: number
  keys: string[]
  link: string | null
  picture: string | null
  // A click in the preview, so that writing can start at once.
  clicked: boolean
}
interface EditBarProps {
  picked: Picked | null
  language: SiteLanguage
  onStep: (by: 1 | -1) => void
  // Leaves the part first, and then the edit mode.
  onEscape: () => void
  onClose: () => void
}
export function EditBar({ picked, language, onStep, onEscape, onClose }: EditBarProps) {
  const { config, t } = useGenerator()
  const several = config.siteLanguages.length > 1
  const name = picked && itemOf(picked.item)?.name
  return (
    <div className="g-edit" id="g-edit" role="region" aria-label={t('editMode')} onKeyDown={(e) => e.key === 'Escape' && !e.defaultPrevented && onEscape()}>
      <div className="g-edit-head">
        <p role="status">{name ? <b>{name}</b> : t('editHint')}{name && several && <small> · {t(language === 'vi' ? 'inVi' : 'inEn')}</small>}</p>
        <IconButton icon="back" size={18} data-g="edit-prev" label={t('editPrev')} onClick={() => onStep(-1)} />
        <IconButton icon="arrow" size={18} data-g="edit-next" label={t('editNext')} onClick={() => onStep(1)} />
        <IconButton icon="close" size={18} data-g="edit-close" label={t('editDone')} onClick={onClose} />
      </div>
      {picked && <Fields picked={picked} language={language} key={JSON.stringify([picked, language])} />}
    </div>
  )
}
// Pictures that nothing shows any more would only make the project larger.
const tidy = (config: Config, edits: Config['edits'], images = config.images): Partial<Config> => ({
  edits,
  images: Object.fromEntries(Object.entries(images).filter(([id]) => usesPicture({ ...config, edits }, id))),
})
function Fields({ picked, language }: { picked: Picked; language: SiteLanguage }) {
  const { config, t, change } = useGenerator()
  const [busy, setBusy] = useState(false)
  const item = itemOf(picked.item)!
  const edits = config.edits[item.id] ?? {}
  const slots = slotsOf(item)
  const { keys, link, picture } = picked
  const shown = picture === null ? undefined : edits.pictures?.[picture]
  const places = config.pages.filter((page) => page.templateId === item.id || page.blocks.includes(item.id)).length + Number(config.selectedComponents.includes(item.id))
  async function upload() {
    const file = await pickFile('image/*')
    if (!file) return
    setBusy(true)
    try {
      const { id, data } = await readPicture(file)
      if (Object.keys(config.images).length >= LIMITS.images && !config.images[id]) toast(t('tooManyPictures', { n: LIMITS.images }))
      else change((c) => tidy(c, setPicture(c.edits, item, picture!, { id, alt: c.edits[item.id]?.pictures?.[picture!]?.alt ?? '' }), { ...c.images, [id]: data }), { whole: true })
    } catch {
      toast(t('badPicture'))
    }
    setBusy(false)
  }
  return (
    <div className="g-edit-fields">
      {keys.map((key, i) => (
        <label className="field" key={key}>
          {t(key[0] === 'p' ? 'editPlaceholder' : 'editText')}
          <textarea
            name={'edit.' + key}
            rows={1}
            autoFocus={picked.clicked && i === 0}
            onFocus={(e) => e.target.select()}
            maxLength={LIMITS.text}
            lang={language}
            value={currentText(edits, slots, language, key)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            onChange={(e) => change((c) => ({ edits: setText(c.edits, item, language, key, e.target.value.replace(/\s*\n\s*/g, ' ')) }))}
          />
        </label>
      ))}
      {link !== null && <LinkField value={edits.links?.[link] ?? ''} onChange={(value) => change((c) => ({ edits: setLink(c.edits, item, link, value || null) }), { whole: true })} />}
      {picture !== null && (
        <div className="g-edit-picture">
          <Button icon="upload" data-g="edit-picture" aria-busy={busy || undefined} disabled={busy} onClick={upload}>
            {t(shown ? 'changePicture' : 'usePicture')}
          </Button>
          {shown && (
            <>
              <label className="field">
                {t('pictureAlt')}
                <input name="edit.alt" value={shown.alt} maxLength={LIMITS.alt} autoComplete="off" onChange={(e) => change((c) => ({ edits: setPicture(c.edits, item, picture, { ...shown, alt: e.target.value }) }))} />
              </label>
              <button type="button" className="chip pill-quiet" data-g="edit-no-picture" onClick={() => change((c) => tidy(c, setPicture(c.edits, item, picture, null)), { whole: true })}>
                {t('noPicture')}
              </button>
            </>
          )}
        </div>
      )}
      {!keys.length && link === null && picture === null && <p className="g-hint">{t('editNothing')}</p>}
      <div className="g-edit-foot">
        {places > 1 && <p className="g-hint">{t('editShared', { n: places })}</p>}
        {config.edits[item.id] && (
          <button
            type="button"
            className="g-link"
            data-g="edit-reset"
            onClick={() =>
              change((c) => {
                const others = Object.entries(c.edits).filter(([id]) => id !== item.id)
                return tidy(c, Object.fromEntries(others))
              }, { whole: true })
            }
          >
            {t('editReset', item)}
          </button>
        )}
      </div>
    </div>
  )
}
function LinkField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { config, t } = useGenerator()
  const outside = !!value && !value.startsWith('page:')
  const [writing, setWriting] = useState(outside)
  const [draft, setDraft] = useState(outside ? value : '')
  const complete = (text: string) => (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(text) ? 'https://' + text : text.trim())
  const wrong = writing && draft !== '' && !LINK.test(complete(draft))
  return (
    <>
      <SelectField
        name="edit.link"
        label={t('editLink')}
        options={[['', t('linkNone')], ...config.pages.map((page, i): [string, string] => ['page:' + i, t('linkPage', { name: page.name || '/' + page.path })]), ['url', t('linkUrl')]]}
        value={writing ? 'url' : value}
        onChange={(next) => {
          setWriting(next === 'url')
          if (next !== 'url') onChange(next)
          else if (draft && LINK.test(complete(draft))) onChange(complete(draft))
        }}
      />
      {writing && (
        <label className="field">
          {t('linkAddress')}
          <input
            name="edit.url"
            inputMode="url"
            placeholder="https://"
            value={draft}
            maxLength={LIMITS.link}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={wrong}
            aria-describedby="g-error-link"
            onChange={(e) => {
              setDraft(e.target.value)
              const next = complete(e.target.value)
              onChange(LINK.test(next) ? next : '')
            }}
          />
          <span className="g-error" id="g-error-link" hidden={!wrong}>
            {t('badAddress')}
          </span>
        </label>
      )}
    </>
  )
}
