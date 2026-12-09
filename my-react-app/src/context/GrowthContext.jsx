import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { growthApi } from '../api/growthApi'
import { useAuth } from './AuthContext'
const GrowthContext = createContext(null)
export function GrowthProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [data, setData] = useState({ ambitions: [], goals: [], taskGroups: [], tasks: [] })
  const [loading, setLoading] = useState(false); const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true); setError('')
    try {
      const results = await Promise.allSettled([growthApi.ambitions.list(), growthApi.goals.list(), growthApi.taskGroups.list(), growthApi.tasks.list()])
      const keys = ['ambitions', 'goals', 'taskGroups', 'tasks']; const next = {}
      results.forEach((result, index) => { next[keys[index]] = result.status === 'fulfilled' ? result.value : []; })
      setData(next)
      const failed = results.find((result) => result.status === 'rejected')
      if (failed) setError(failed.reason.response?.data?.detail || 'Some growth data could not be loaded. Retry, or check that the Growth endpoints are available.')
    } catch (e) { setError(e.response?.data?.detail || 'Growth data could not be loaded. The growth service may be unavailable.'); }
    finally { setLoading(false) }
  }, [isAuthenticated])
  useEffect(() => { if (isAuthenticated) refresh(); else setData({ ambitions: [], goals: [], taskGroups: [], tasks: [] }) }, [isAuthenticated, refresh])
  const value = useMemo(() => ({ ...data, loading, error, refresh, setData }), [data, loading, error, refresh])
  return <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>
}
export const useGrowth = () => useContext(GrowthContext)
