import type { MouseEvent, ReactNode } from 'react'
import { DEPENDENCIES } from '../../generator/catalog/dependencies'
import type { TextKey, Translate } from '../../generator/i18n'
import type { FixStep, Problem } from '../../generator/types'
import { Icon } from '../icon'
import { Select, type Option } from '../select'
import { useGenerator } from './context'

// Call it before the clicked button disappears or gets disabled, so that keyboard users stay in
// the same section.
export const keepFocus = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })

interface ChoicesProps<T extends string> {
  name: string
  label: string
  options: readonly (readonly [T, string])[]
  value?: T
  onChange: (value: T) => void
}
export function Choices<T extends string>({ name, label, options, value, onChange }: ChoicesProps<T>) {
  return (
    <fieldset className="g-field">
      <legend>{label}</legend>
      <div className="segment">
        {options.map(([id, text]) => (
          <label key={id}>
            <input type="radio" name={name} value={id} checked={id === value} onChange={() => onChange(id)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function SelectField(props: { name: string; label: string; options: readonly Option[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="field">
      {props.label}
      <Select {...props} />
    </div>
  )
}
export const pairs = (list: readonly TextKey[], t: Translate): Option[] => list.map((key) => [key, t(key)])

const depName = (id: string) => DEPENDENCIES[id]?.name ?? id
export { depName }
export function errorText({ code, params = {} }: Problem, t: Translate) {
  const names: Record<string, unknown> = { ...params }
  if (typeof params.id === 'string') names.id = depName(params.id)
  if (Array.isArray(params.ids)) names.ids = params.ids.map(depName).join(', ')
  return t(((code === 'ciWithoutChecks' ? 'w_' : 'e_') + code) as TextKey, names)
}
// The problems of one field. `children` may offer a way out.
export function FieldErrors({ field, children }: { field: string; children?: (problem: Problem) => ReactNode }) {
  const { errors, t } = useGenerator()
  const own = errors.filter((e) => e.field === field)
  return (
    <p className="g-error" id={'g-error-' + field} hidden={!own.length}>
      {own.map((problem) => (
        <span key={problem.code}>
          {errorText(problem, t)} {children?.(problem)}
        </span>
      ))}
    </p>
  )
}

interface BulkProps {
  kind: string
  found: number
  all: number
  chosen: number
  // How many entries stay selected after "clear all".
  least?: number
  onAll: () => void
  onNone: () => void
}
// "Select all" follows the current search, so its label says how many it will add.
export function Bulk({ kind, found, all, chosen, least = 0, onAll, onNone }: BulkProps) {
  const { t } = useGenerator()
  return (
    <div className="g-bulk">
      <span role="status">{t('chosenOf', { n: chosen, all })}</span>
      <button type="button" className="chip" data-g="all" data-id={kind} disabled={!found} onClick={onAll}>
        {found === all ? t('selectAll') : t('selectFound', { n: found })}
      </button>
      <button
        type="button"
        className="chip pill-quiet"
        data-g="none"
        data-id={kind}
        disabled={chosen <= least}
        onClick={(e) => {
          keepFocus(e)
          onNone()
        }}
      >
        {t('clear')}
      </button>
    </div>
  )
}

// Dependency problems, each with buttons that solve it.
export function Conflicts() {
  const { errors, t, change } = useGenerator()
  function label(steps: FixStep[], { code, params }: Problem) {
    const add = steps.find((s) => s.add)?.add
    if (add) return t('swap', { name: depName(add) })
    if (code !== 'exclusive') return t('drop', { name: depName(steps[0].remove!) })
    const kept = (params!.ids as string[]).find((id) => !steps.some((s) => s.remove === id))
    return t('keep', { name: depName(kept!) })
  }
  function solve(steps: FixStep[]) {
    const removed = steps.map((s) => s.remove)
    const added = steps.flatMap((s) => s.add ?? [])
    change(({ deps }) => ({ deps: [...new Set([...deps.filter((id) => !removed.includes(id)), ...added])] }))
  }
  return errors
    .filter((e) => e.fixes?.length)
    .map((error) => (
      <div className="g-conflict" role="alert" key={JSON.stringify([error.code, error.params])}>
        <p>
          <Icon name="warning" size={17} />
          {errorText(error, t)}
        </p>
        <div>
          {error.fixes!.map((steps) => (
            <button
              type="button"
              className="chip"
              data-g="fix"
              key={JSON.stringify(steps)}
              onClick={(e) => {
                keepFocus(e)
                solve(steps)
              }}
            >
              {label(steps, error)}
            </button>
          ))}
        </div>
      </div>
    ))
}
