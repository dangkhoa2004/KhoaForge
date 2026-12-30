'use client'
import { save, useUserData } from '../lib/user-data'
import { Button, IconButton } from './button'
import { Icon } from './icon'
import { closeModal, Modal } from './modal'

export function Notifications({ onClose }: { onClose: () => void }) {
  const { notes } = useUserData()
  const read = (index?: number) => save('notes', notes.map((n, i) => ({ ...n, read: n.read || index === undefined || i === index })))
  return (
    <Modal label="Thông báo" onClose={onClose}>
      <div className="toolbar">
        <h2 className="text-xl font-medium">Thông báo</h2>
        <IconButton icon="close" label="Đóng" data-do="close" onClick={closeModal} />
      </div>
      <div className="flex gap-2 my-4">
        <Button icon="check" className="chip" onClick={() => read()}>
          Đọc tất cả
        </Button>
        <Button icon="trash" className="chip pill-risk" onClick={() => save('notes', [])}>
          Xóa tất cả
        </Button>
      </div>
      {notes.map((n, i) => (
        <button type="button" className="result" key={i} onClick={() => read(i)}>
          <Icon name={n.read ? 'check' : 'bell'} />
          <span>
            {n.text}
            <small>
              {n.time}
              {!n.read && ' · Chưa đọc'}
            </small>
          </span>
        </button>
      ))}
      {!notes.length && 'Chưa có thông báo.'}
    </Modal>
  )
}
