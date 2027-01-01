import {SymbolIcon} from '../components/Symbol'
import { useEffect, useRef, type ReactNode } from 'react'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Sheet({ title, onClose, children }: SheetProps) {
  const drag=useRef(0)
  function settle(handle:HTMLElement,close:boolean){
    const panel=handle.parentElement!
    panel.style.transition='translate 180ms ease-out'
    panel.style.translate=close?'0 100%':''
    if(close)setTimeout(()=>{if(panel.isConnected){panel.style.translate='';onClose()}},180)
  }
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
        <div className="pull-tab" aria-hidden="true"
          onPointerDown={e=>{
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current=e.clientY
            e.currentTarget.parentElement!.style.transition='none'
          }}
          onPointerMove={e=>{
            if(e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.parentElement!.style.translate='0 '+Math.max(0,e.clientY-drag.current)+'px'
          }}
          onPointerUp={e=>settle(e.currentTarget,e.clientY-drag.current>75)}
          onPointerCancel={e=>settle(e.currentTarget,false)}
        ><div className="sheet-handle"/></div>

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
