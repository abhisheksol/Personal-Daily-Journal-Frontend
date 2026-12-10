import Dialog from './Dialog'
import { Button } from './Button'
export function Modal({
  open,
  onClose,
  title,
  children,
  confirmLabel = 'Confirm',
  onConfirm,
  danger,
}) {
  if (!open) return null
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="modal-body">{children}</div>
      <div className="modal-actions">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
