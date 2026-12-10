import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { growthApi } from '../api/growthApi'
import { useAuth } from './AuthContext'

import useTaskClock from './useTaskClock'

const GrowthContext = createContext(null)
const empty = { ambitions: [], goals: [], taskGroups: [], tasks: [] }
const keys = Object.keys(empty)

function Collections({ user, children }) {
  const [data, setData] = useState(empty)
  const [status, setStatus] = useState({})
  const now = useTaskClock(data.tasks)
  const versions = useRef({})
  const refresh = useCallback(
    async (key) => {
      if (!user) return
      await Promise.all(
        (key ? [key] : keys).map(async (name) => {
          const version = (versions.current[name] || 0) + 1
          versions.current[name] = version
          setStatus((previous) => ({ ...previous, [name]: 'loading' }))
          try {
            const rows = await growthApi[name].list()
            if (version !== versions.current[name]) return
            setData((previous) => ({
              ...previous,
              [name]: rows.filter(
                (row) => row.user == null || String(row.user) === user.id,
              ),
            }))
            setStatus((previous) => ({ ...previous, [name]: 'ready' }))
          } catch {
            if (version === versions.current[name])
              setStatus((previous) => ({ ...previous, [name]: 'error' }))
          }
        }),
      )
    },
    [user],
  )
  useEffect(() => {
    let active = true
    queueMicrotask(() => {
      if (active) void refresh()
    })
    return () => {
      active = false
    }
  }, [refresh])
  const updateTask = useCallback((updated) => {
    setData((previous) => ({
      ...previous,
      tasks: previous.tasks.map((task) =>
        String(task.id) === String(updated.id) ? { ...task, ...updated } : task,
      ),
    }))
  }, [])
  const value = useMemo(() => {
    const ownGoals = new Set(data.goals.map((goal) => String(goal.id)))
    return {
      ...data,
      now,
      taskGroups: data.taskGroups.filter((group) =>
        ownGoals.has(String(group.goal)),
      ),
      status,
      refresh,
      updateTask,
    }
  }, [data, status, refresh, updateTask, now])
  return (
    <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>
  )
}
export function GrowthProvider({ children }) {
  const { user } = useAuth()
  return (
    <Collections key={user?.id || 'guest'} user={user}>
      {children}
    </Collections>
  )
}
export const useGrowth = () => useContext(GrowthContext)
