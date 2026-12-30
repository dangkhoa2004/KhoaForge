import { usesPicture } from '../../generator/core/edits'
import { LIMITS } from '../../generator/core/validate'
import { LANGUAGE_NAMES } from '../../generator/generators/site'
import type { SiteLanguage } from '../../generator/types'
import { toast } from '../../lib/feedback'
import { drawShareImage, pickFile, readPicture, type Picture } from '../../lib/pictures'
import { themeOf } from '../../generator/catalog/themes'
import { Button } from '../button'
import { useGenerator } from './context'
import { Choices, FieldErrors, SelectField } from './controls'

const LANGUAGES = Object.entries(LANGUAGE_NAMES) as [SiteLanguage, string][]
// The languages of the project, and what search engines and link previews read.
export function SiteSection() {
  const { config, t, change, errors } = useGenerator()
  const [main, other] = config.siteLanguages
  const second = (id: SiteLanguage) => LANGUAGES.map(([x]) => x).find((x) => x !== id)!
  const choose = (key: 'favicon' | 'shareImage', picture: Picture | null) =>
    change((c) => {
      const next = { ...c, [key]: picture?.id ?? '' }
      const images = Object.fromEntries(Object.entries(picture ? { ...c.images, [picture.id]: picture.data } : c.images).filter(([id]) => usesPicture(next, id)))
      return { [key]: next[key], images }
    }, { whole: true })
  async function upload(key: 'favicon' | 'shareImage') {
    const file = await pickFile('image/*')
    if (!file) return
    try {
      choose(key, await readPicture(file, key === 'favicon' ? { size: 256, square: true } : { size: 1200 }))
    } catch {
      toast(t('badPicture'))
    }
  }
  async function draw() {
    await document.fonts.ready
    choose('shareImage', drawShareImage({ name: config.name, description: config.description, colors: themeOf(config.defaultThemeId, config.customThemes).colors }))
  }
  return (
    <div id="g-site">
      <div className="g-two">
        <SelectField name="siteLanguage" label={t('mainLanguage')} options={LANGUAGES} value={main} onChange={(id) => change({ siteLanguages: other ? [id as SiteLanguage, second(id as SiteLanguage)] : [id as SiteLanguage] }, { whole: true })} />
        <Choices
          name="lingual"
          label={t('siteLanguages')}
          options={[['one', t('oneLanguage')], ['two', t('twoLanguages')]] as const}
          value={other ? 'two' : 'one'}
          onChange={(value) => change({ siteLanguages: value === 'two' ? [main, second(main)] : [main] }, { whole: true })}
        />
      </div>
      <p className="g-hint">{t(other ? 'twoLanguagesHint' : 'oneLanguageHint', { language: LANGUAGE_NAMES[second(main)] })}</p>
      <div className="g-two">
        <div className="g-wide">
          <label className="field">
            {t('siteUrl')}
            <input
              name="siteUrl"
              inputMode="url"
              placeholder="https://example.com"
              value={config.siteUrl}
              maxLength={LIMITS.link}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="g-error-siteUrl g-hint-siteUrl"
              aria-invalid={errors.some((e) => e.field === 'siteUrl')}
              onChange={(e) => change({ siteUrl: e.target.value })}
            />
          </label>
          <p className="g-hint" id="g-hint-siteUrl">
            {t('siteUrlHint')}
          </p>
          <FieldErrors field="siteUrl" />
        </div>
        {(['favicon', 'shareImage'] as const).map((key) => (
          <div className="g-site-picture" data-picture={key} key={key}>
            <p>{t(key)}</p>
            {config[key] ? (
              // A picture from this browser, which next/image cannot optimise.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={config.images[config[key]]} alt={t(key)} />
            ) : (
              <small>{t(key === 'favicon' ? 'faviconHint' : 'shareImageHint')}</small>
            )}
            <div className="g-get">
              <Button icon="upload" data-g={'upload-' + key} onClick={() => upload(key)}>
                {t('choosePicture')}
              </Button>
              {key === 'shareImage' && (
                <Button icon="palette" data-g="draw-share" onClick={draw}>
                  {t('drawPicture')}
                </Button>
              )}
              {config[key] && (
                <button type="button" className="chip pill-quiet" data-g={'no-' + key} onClick={() => choose(key, null)}>
                  {t('noPicture')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
