import { useMemo } from 'react'
import { autoUpdate, flip, shift, offset, size, useFloating, useDismiss, useInteractions, FloatingFocusManager, FloatingPortal } from '@floating-ui/react'
import { diffWordsWithSpace } from 'diff'
import { Sparkles, X } from 'lucide-react'

export function WritingDiff({ original, improved, removed = false }) {
  const parts = useMemo(() => diffWordsWithSpace(original, improved), [original, improved])
  return <>{parts.filter(part => removed ? !part.added : !part.removed).map((part, i) => part.added ? <ins key={i}>{part.value}</ins> : part.removed ? <del key={i}>{part.value}</del> : <span key={i}>{part.value}</span>)}</>
}
export default function AIWritingSuggestion({ anchor, suggestion, stale, onClose, onAccept, onReject, onRegenerate, busy }) {
  const { refs, floatingStyles, context } = useFloating({
    open: true, onOpenChange: open => { if (!open) onClose() }, elements: { reference: anchor }, placement: 'bottom-end', whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip(), shift({ padding: 12 }), size({ padding: 12, apply({ availableHeight, elements }) { elements.floating.style.maxHeight = `${Math.max(160, availableHeight)}px` } })],
  })
  const dismiss = useDismiss(context)
  const { getFloatingProps } = useInteractions([dismiss])
  return <FloatingPortal><FloatingFocusManager context={context} modal={false} initialFocus={-1} returnFocus>
    <section ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className="ai-suggestion" role="dialog" aria-label="AI writing suggestion">
      <header><Sparkles size={20}/><div><strong>A little more polished</strong><small>AI writing suggestion</small></div><button type="button" className="icon-button" aria-label="Close suggestion" onClick={onClose}><X size={18}/></button></header>
      <div className="ai-suggestion-body"><span className="eyebrow">Your words</span><p className="ai-original"><WritingDiff {...suggestion} removed /></p><span className="eyebrow">A gentle refinement</span><p><WritingDiff {...suggestion}/></p>
        {stale && <p className="ai-stale" role="status">You’ve updated this paragraph since the suggestion was generated. <button type="button" disabled={busy} onClick={onRegenerate}>Regenerate suggestion</button></p>}
      </div>
      <footer><button type="button" className="button button-secondary" onClick={onReject}>Keep original</button><button type="button" className="button button-primary" disabled={stale || busy} onClick={onAccept}>Replace text</button></footer>
    </section>
  </FloatingFocusManager></FloatingPortal>
}
