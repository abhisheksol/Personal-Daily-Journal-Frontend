import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { X } from 'lucide-react'

export default function Dialog({ title, onClose, busy, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      previous?.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="editor-dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <header>
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            disabled={busy}
            aria-label="Close"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        {children}
      </motion.div>
    </dialog>
  )
}
