import { useEffect, useState } from 'react'
import { journalApi } from '../api/journalApi'

export default function useJournalEntry(id) {
  const [result, setResult] = useState({ id: null, entry: null, loading: false, error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    setResult({ id, entry: null, loading: true, error: '' })
    Promise.resolve().then(() => journalApi.get(id, { signal: controller.signal })).then(entry => {
      if (!controller.signal.aborted) setResult({ id, entry, loading: false, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ id, entry: null, loading: false, error: error.response?.status === 404 ? 'This reflection could not be found.' : 'Your reflection could not be loaded. Please try again.' })
    })
    return () => controller.abort()
  }, [id, attempt])
  return { ...(result.id === id ? result : { entry: null, loading: Boolean(id), error: '' }), retry: () => setAttempt(n => n + 1) }
}
