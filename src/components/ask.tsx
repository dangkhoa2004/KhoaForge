'use client'
import { useEffect, useRef } from 'react'
import { openDialog } from '../lib/dialog'
import { askStore } from '../lib/feedback'
import { useStore } from '../lib/store'
import { Icon } from './icon'

// The confirm dialog of lib/feedback.ts. It may open above the other dialogs.
export function AskDialog() {
  const dialog = useRef<HTMLDialogElement>(null)
  const question = useStore(askStore, null)
  useEffect(() => {
    const el = dialog.current!
    if (!question) return
    el.returnValue = ''
    openDialog(el)
    // The safe answer has the focus when the other one deletes something.
    el.querySelector<HTMLElement>(question.danger ? '[value=""]' : '[value=yes]')!.focus()
    return () => {
      if (el.open) el.close()
    }
  }, [question])
  function close() {
    question?.answer(dialog.current!.returnValue === 'yes')
    askStore.set(null)
  }
  const { title, detail, yes = 'Đồng ý', no = 'Hủy', danger } = question ?? { title: '' }
  return (
    <dialog
      id="ask"
      ref={dialog}
      role="alertdialog"
      aria-labelledby="ask-title"
      aria-describedby="ask-text"
      data-danger={danger ? '' : undefined}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close('')}
    >
      <form method="dialog">
        <span className="ask-mark">
          <Icon name={danger ? 'trash' : 'help'} size={24} />
        </span>
        <h2 id="ask-title">{title}</h2>
        <p id="ask-text" hidden={!detail}>
          {detail}
        </p>
        <div className="ask-actions">
          <button value="" className="pill pill-soft">
            {no}
          </button>
          <button value="yes" className={'pill ' + (danger ? 'pill-danger' : 'pill-main')}>
            {yes}
          </button>
        </div>
      </form>
    </dialog>
  )
}
