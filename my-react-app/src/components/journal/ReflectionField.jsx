import { memo, useEffect, useRef, useState } from 'react'
import { Check, PenLine, Sparkles, Undo2 } from 'lucide-react'
import AIWritingSuggestion from './AIWritingSuggestion'
import AIWritingLoader from './AIWritingLoader'
function ReflectionField({ index, title, description, placeholder, value, onChange, field, ai }) {
  const ref = useRef(null)
  const [anchor, setAnchor] = useState(null)
  const timer = useRef(null)
  const [typing, setTyping] = useState(false)
  const [finished, setFinished] = useState(false)
  useEffect(() => {
    if (ref.current) { ref.current.style.height = 'auto'; ref.current.style.height = `${Math.max(128, ref.current.scrollHeight)}px` }
  }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])
  const words = value.trim() ? value.trim().split(/\s+/).length : 0
  const suggestion = ai?.suggestions[field]
  const replaced = ai?.undo[field] && value === ai.undo[field].improved
  return <section className={`reflection-field living-field ${typing ? 'is-writing' : ''} ${replaced ? 'is-polished' : ''}`}>
    <div className="reflection-number">{String(index).padStart(2, '0')}</div>
    <div className="reflection-copy"><label htmlFor={`field-${index}`}>{title}</label><p>{description}</p>
      <div className="living-paper"><textarea ref={ref} id={`field-${index}`} value={value} onFocus={() => setFinished(false)} onBlur={() => { setFinished(Boolean(value.trim())); setTyping(false) }} onChange={e => { onChange(e.target.value); setTyping(true); clearTimeout(timer.current); timer.current = setTimeout(() => setTyping(false), 900) }} placeholder={placeholder} rows="4" aria-describedby={`field-help-${index}`} /><PenLine className="writing-pen" aria-hidden="true"/><span className="living-ink" aria-hidden="true"/></div>
      <div className="writing-toolbar"><small id={`field-help-${index}`}>{finished && <Check size={13} aria-label="Section written"/>} {words ? `${words} ${words === 1 ? 'word' : 'words'}` : 'A little space for your thoughts.'}</small>
        <div>{replaced && <button type="button" onClick={() => ai.undoField(field)}><Undo2 size={14}/> Undo</button>}
          {suggestion && <button ref={setAnchor} type="button" className="suggestion-ready" aria-expanded={ai.active === field} onClick={() => ai.setActive(ai.active === field ? null : field)}><Sparkles size={14}/> Review suggestion</button>}
          {!suggestion && <button type="button" disabled={!value.trim() || Boolean(ai?.pending)} onClick={() => ai.run(field)}><Sparkles size={14}/> Improve writing</button>}
        </div>
      </div>
      {ai?.pending === field && <AIWritingLoader onCancel={ai.cancel}/>}
      {suggestion && anchor && ai.active === field && <AIWritingSuggestion anchor={anchor} suggestion={suggestion} stale={value !== suggestion.original} busy={Boolean(ai.pending)} onClose={() => ai.setActive(null)} onAccept={() => ai.accept([field])} onReject={() => ai.dismiss(field)} onRegenerate={() => ai.run(field)}/>}
    </div>
  </section>
}
export default memo(ReflectionField)
