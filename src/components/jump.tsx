'use client'
import { Icon, type UiIcon } from './icon'

export type JumpTarget = readonly [id: string, icon: UiIcon, text: string]
export function JumpNav({ label, targets, onJump }: { label: string; targets: readonly JumpTarget[]; onJump?: () => void }) {
  return (
    <nav className="jump" aria-label={label}>
      {targets.map(([id, icon, text]) => (
        <button
          type="button"
          key={id}
          onClick={() => {
            onJump?.()
            // The target may only appear after the jump cleared a search.
            requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
          }}
        >
          <Icon name={icon} size={17} />
          {text}
        </button>
      ))}
    </nav>
  )
}
