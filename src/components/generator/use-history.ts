import { useCallback, useReducer } from 'react'
import type { Config } from '../../generator/types'

// The configuration, and the saved project that it belongs to.
export interface Work {
  config: Config
  project: string | null
}
interface History {
  past: Work[]
  now: Work
  future: Work[]
  // When the last change was made, and to which fields.
  at: number
  fields: string
}
export type Patch = Partial<Config> | ((config: Config) => Partial<Config>)
type Action =
  | { type: 'change'; patch: Patch; at: number; project?: string | null; whole?: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  // Not a step of its own: pictures that arrive later, or the first save of a project.
  | { type: 'amend'; work: Partial<Work> | ((work: Work) => Partial<Work>) }

const LIMIT = 100
// Typing a word is one step.
const PAUSE = 700
function reduce(state: History, action: Action): History {
  const { past, now, future } = state
  if (action.type === 'undo') return past.length ? { past: past.slice(0, -1), now: past.at(-1)!, future: [now, ...future], at: 0, fields: '' } : state
  if (action.type === 'redo') return future.length ? { past: [...past, now], now: future[0], future: future.slice(1), at: 0, fields: '' } : state
  if (action.type === 'amend') {
    const next = { ...now, ...(typeof action.work === 'function' ? action.work(now) : action.work) }
    if (next.project === now.project) return { ...state, now: next }
    // The steps before belong to the same work, so undoing them stays in the project.
    const same = past.findLastIndex((work) => work.project !== now.project)
    const move = (work: Work): Work => ({ ...work, project: next.project })
    return { ...state, past: past.map((work, i) => (i > same ? move(work) : work)), now: next, future: future.map((work) => (work.project === now.project ? move(work) : work)) }
  }
  const patch = typeof action.patch === 'function' ? action.patch(now.config) : action.patch
  const changed = (Object.keys(patch) as (keyof Config)[]).filter((key) => patch[key] !== now.config[key])
  const next: Work = { config: { ...now.config, ...patch }, project: action.project === undefined ? now.project : action.project }
  if (!changed.length && next.project === now.project) return state
  const fields = changed.join()
  // Only text is typed. Every click is a step.
  const typed = !action.whole && changed.every((key) => typeof patch[key] === 'string' || key === 'edits' || key === 'pages' || key === 'customThemes' || key === 'badgeOptions')
  const joins = typed && past.length > 0 && fields === state.fields && action.at - state.at < PAUSE
  return { past: joins ? past : [...past, now].slice(-LIMIT), now: next, future: [], at: action.at, fields }
}

export function useHistory(initial: () => Work) {
  const [{ past, now, future }, dispatch] = useReducer(reduce, null, (): History => ({ past: [], now: initial(), future: [], at: 0, fields: '' }))
  const change = useCallback((patch: Patch, options?: { project?: string | null; whole?: boolean }) => dispatch({ type: 'change', patch, at: Date.now(), ...options }), [])
  const amend = useCallback((work: Partial<Work> | ((work: Work) => Partial<Work>)) => dispatch({ type: 'amend', work }), [])
  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [])
  return { ...now, change, amend, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 }
}
