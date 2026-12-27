import {SymbolIcon} from '../components/Symbol'
import { useEffect, type ReactNode } from 'react'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Sheet({ title, onClose, children }: SheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        {/* Standard Modal Header with Top-Left Close Button */}
        <div className="sheet-header">
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close"
            title="Close (Esc)"
          >
            <SymbolIcon name="X"/>
          </button>
          <h2 className="sheet-title">{title}</h2>
          <div className="sheet-header-spacer" />
        </div>

        <div className="sheet-content">
          {children}
        </div>
      </div>
    </div>
  )
}
