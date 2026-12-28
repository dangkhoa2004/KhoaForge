import type { CSSProperties } from 'react'
import { dependenciesOf } from '../../generator/catalog/dependencies'
import { FRAMEWORKS } from '../../generator/catalog/frameworks'
import { switchFramework } from '../../generator/core/validate'
import type { Config, FrameworkId } from '../../generator/types'
import { Choices, FieldErrors, SelectField } from './controls'
import { useGenerator } from './context'

// Packages of another framework are dropped, unless there is a direct counterpart.
const COUNTERPARTS: Record<string, string> = { 'react-router': 'vue-router', 'vue-router': 'react-router', zustand: 'pinia', redux: 'pinia', pinia: 'zustand' }
function changeFramework(current: Config, framework: FrameworkId) {
  const config = switchFramework(current, framework)
  const allowed = dependenciesOf(framework)
  const deps = config.deps.map((id) => (allowed.includes(id) ? id : COUNTERPARTS[id])).filter((id) => allowed.includes(id))
  return { ...config, deps: [...new Set(deps)] }
}
type TextFieldName = 'name' | 'description' | 'projectVersion' | 'author'
function TextField({ name, max, required }: { name: TextFieldName; max: number; required?: boolean }) {
  const { config, t, errors, change } = useGenerator()
  const checked = name === 'name' || name === 'projectVersion'
  return (
    <label className="field">
      {t(name)}
      <input
        name={name}
        value={config[name]}
        maxLength={max}
        required={required}
        autoComplete="off"
        spellCheck={false}
        aria-describedby={checked ? `g-error-${name}${name === 'name' ? ' g-hint-name' : ''}` : undefined}
        aria-invalid={checked ? errors.some((e) => e.field === name) : undefined}
        onChange={(e) => change({ [name]: e.target.value })}
      />
    </label>
  )
}
export function ProjectSection() {
  const { config, t, change } = useGenerator()
  const { versions, languages, packageManagers } = FRAMEWORKS[config.framework]
  return (
    <>
      <fieldset className="g-field">
        <legend>{t('framework')}</legend>
        <div className="g-frameworks">
          {(Object.keys(FRAMEWORKS) as FrameworkId[]).map((id) => {
            const { name, mark, accent, versions } = FRAMEWORKS[id]
            return (
              <label className="g-pick" key={id}>
                <input type="radio" name="framework" value={id} checked={id === config.framework} onChange={() => change((c) => changeFramework(c, id))} />
                <span>
                  <i className="g-mark" style={{ '--mark': accent } as CSSProperties} aria-hidden="true">
                    {mark}
                  </i>
                  <b>{name}</b>
                  <small>{versions[0]}</small>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className="g-two">
        {versions.length > 1 && (
          <SelectField name="version" label={t('framework')} options={versions.map((v) => [v, v])} value={config.version} onChange={(version) => change({ version })} />
        )}
        {languages.length > 1 && (
          <Choices
            name="language"
            label={t('codeLanguage')}
            options={languages.map((l) => [l, l === 'typescript' ? 'TypeScript' : 'JavaScript'] as const)}
            value={config.language}
            onChange={(language) => change({ language })}
          />
        )}
        {packageManagers.length > 0 && (
          <Choices
            name="packageManager"
            label={t('packageManager')}
            options={packageManagers.map((p) => [p, p] as const)}
            value={config.packageManager}
            onChange={(packageManager) => change({ packageManager })}
          />
        )}
      </div>
      <div className="g-two">
        <div className="g-wide">
          <TextField name="name" max={100} required />
          <p className="g-hint" id="g-hint-name">
            {t('nameHint')}
          </p>
          <FieldErrors field="name">
            {({ code, params }) =>
              code === 'slug' &&
              typeof params?.slug === 'string' &&
              params.slug && (
                <button
                  type="button"
                  className="g-link"
                  data-g="slug"
                  data-id={params.slug}
                  onClick={() => {
                    change({ name: params.slug as string })
                    document.querySelector<HTMLInputElement>('[name=name]')?.focus()
                  }}
                >
                  {t('e_useSlug', params)}
                </button>
              )
            }
          </FieldErrors>
        </div>
        <div className="g-wide">
          <TextField name="description" max={200} />
        </div>
        <div>
          <TextField name="projectVersion" max={40} />
          <FieldErrors field="projectVersion" />
        </div>
        <div>
          <TextField name="author" max={100} />
        </div>
      </div>
    </>
  )
}
