import { useEffect, useRef, useState } from 'react'
import { useToast } from '../components/ui/Toast'
import { instant, istInput, fromIST } from '../utils/taskTime'

export default function useTaskClock(tasks) {
  const [now, setNow] = useState(Date.now)
  const lastCheck = useRef(now)
  const toast = useToast()
  useEffect(() => {
    let timer
    function check() {
      clearTimeout(timer)
      const current = Date.now()
      const tomorrow = istInput(current + 86400000).slice(0, 10)
      let next = Date.parse(fromIST(tomorrow, '00:00'))
      for (const task of tasks) {
        if (task.completion_date) continue
        const due = instant(task.deadline)
        if (due > lastCheck.current && due <= current) toast('Task due: ' + task.title)
        if (due > current) next = Math.min(next, due)
      }
      lastCheck.current = current
      setNow(current)
      timer = setTimeout(check, Math.max(1, Math.min(next - Date.now(), 60_000)))
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [tasks, toast])
  return now
}
