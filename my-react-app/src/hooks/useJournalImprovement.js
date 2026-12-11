import { useEffect, useRef, useState } from 'react'
import { AI_FIELDS, improveWriting, writingPayload } from '../api/aiWritingApi'

export default function useJournalImprovement(form, setForm, date) {
  const [suggestions, setSuggestions] = useState({})
  const [active, setActive] = useState(null)
  const [pending, setPending] = useState(null)
  const [consent, setConsent] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [undo, setUndo] = useState({})
  const lastTarget = useRef('all')
  const allowed = useRef(false)
  const request = useRef(null)
  const sequence = useRef(0)
  const latest = useRef(form)
  useEffect(() => { latest.current = form }, [form])
  const cancel = () => { sequence.current++; request.current?.abort(); request.current = null; setPending(null) }
  useEffect(() => {
    setSuggestions({}); setActive(null); setUndo({}); setConsent(null); setMessage(''); setError(''); setPending(null)
    return () => { sequence.current++; request.current?.abort(); request.current = null }
  }, [date])

  async function run(field = 'all') {
    if (request.current) return
    if (!allowed.current) { setConsent(field); return }
    lastTarget.current = field
    setError(''); setMessage('')
    const snapshot = { ...latest.current }
    let payload
    try { payload = writingPayload(snapshot, date, field === 'all' ? null : field) }
    catch (e) { setError(e.message); return }
    const keys = (field === 'all' ? AI_FIELDS : [field]).filter(key => snapshot[key].trim())
    if (!keys.length) return
    const controller = new AbortController()
    request.current = controller
    const id = ++sequence.current
    setPending(field)
    try {
      const result = await improveWriting(payload, { signal: controller.signal })
      if (sequence.current !== id) return
      const next = Object.fromEntries(keys.filter(key => result[key] !== snapshot[key]).map(key => [key, { original: snapshot[key], improved: result[key] }]))
      setSuggestions(current => {
        const remaining = { ...current }
        keys.forEach(key => delete remaining[key])
        return { ...remaining, ...next }
      })
      setActive(Object.keys(next)[0] || null)
      setMessage(Object.keys(next).length ? 'Your suggestions are ready to review. Nothing has been replaced.' : 'Your words already read well. No changes suggested.')
    } catch (e) {
      if (id === sequence.current && e.name !== 'AbortError') setError(e.message)
    } finally {
      if (id === sequence.current) { request.current = null; setPending(null) }
    }
  }
  function dismiss(key) {
    setSuggestions(current => { const next = { ...current }; delete next[key]; return next })
    setActive(null)
  }
  function accept(keys) {
    const valid = keys.filter(key => suggestions[key] && latest.current[key] === suggestions[key].original)
    if (!valid.length) return
    const records = Object.fromEntries(valid.map(key => [key, suggestions[key]]))
    setForm(current => ({ ...current, ...Object.fromEntries(valid.filter(key => current[key] === records[key].original).map(key => [key, records[key].improved])) }))
    setUndo(current => ({ ...current, ...records }))
    setSuggestions(current => { const next = { ...current }; valid.forEach(key => delete next[key]); return next })
    setActive(null); setMessage('Words polished. Review your reflection and save when you’re ready.')
  }
  function undoField(key) {
    const record = undo[key]
    if (!record || latest.current[key] !== record.improved) return
    setForm(current => current[key] === record.improved ? { ...current, [key]: record.original } : current)
    setUndo(current => { const next = { ...current }; delete next[key]; return next })
    setMessage('Original words restored.')
  }
  return { suggestions, active, setActive, pending, consent, setConsent, message, error, undo, run, cancel, dismiss, accept, undoField,
    retry: () => run(lastTarget.current),
    approve: () => { const field = consent; allowed.current = true; setConsent(null); run(field) } }
}
