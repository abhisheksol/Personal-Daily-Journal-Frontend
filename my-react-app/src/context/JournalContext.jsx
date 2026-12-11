import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { journalApi } from '../api/journalApi'
import { isValid, parseISO } from 'date-fns'
import { useAuth } from './AuthContext'
const JournalContext = createContext(null)
export function JournalProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true); setError('')
    try {
      const result = await journalApi.listAll()
      setEntries(Array.isArray(result) ? result.filter((entry) => entry && typeof entry === 'object' && typeof entry.date === 'string' && isValid(parseISO(entry.date))) : [])
    } catch (e) { setError(e) } finally { setLoading(false) }
  }, [isAuthenticated])
  useEffect(() => { if (isAuthenticated) refresh(); else { setEntries([]); setLoading(true); setError('') } }, [isAuthenticated, refresh])
  const save = async (entry, payload) => {
    const existing = entry || entries.find((item) => item.date === payload.date)
    const saved = existing ? await journalApi.update(existing.id, payload) : await journalApi.create(payload)
    if (existing && !entries.some(e => e.id != null && String(e.id) === String(saved.id))) {
      // An ID-less history response cannot safely be merged by primary key.
      await refresh()
      return saved
    }
    setEntries((current) => {
      const found = existing && current.some(e => e.id != null && String(e.id) === String(saved.id))
      return found ? current.map(e => e.id != null && String(e.id) === String(saved.id) ? saved : e) : [saved, ...current]
    })
    return saved
  }
  const remove = async (id) => { await journalApi.remove(id); setEntries((e) => e.filter((item) => String(item.id) !== String(id))); await refresh() }
  const value = useMemo(() => ({ entries, loading, error, refresh, save, remove }), [entries, loading, error, refresh])
  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>
}
export const useJournal = () => useContext(JournalContext)
