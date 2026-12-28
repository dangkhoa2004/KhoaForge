import { useSyncExternalStore } from 'react'

// A value that lives outside React, for state that code without a component also reads or changes.
export interface Store<T> {
  get: () => T
  set: (value: T) => void
  subscribe: (listener: () => void) => () => void
}
export function createStore<T>(value: T): Store<T> {
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return
      value = next
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
// `initial` is what the server rendered. React replaces it right after hydration.
export const useStore = <T>(store: Store<T>, initial: T) => useSyncExternalStore(store.subscribe, store.get, () => initial)

const never = () => () => {}
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false)
