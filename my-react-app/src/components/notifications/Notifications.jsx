import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ambitionPath, deviceName, listen, registerPush, supported } from '../../services/push'
import { useAuth } from '../../context/AuthContext'
import './notifications.css'

const Context = createContext(null)
export function NotificationProvider({ children }) {
  const { user } = useAuth()
  const owner = user.id || user.username
  const [permission, setPermission] = useState('Checking')
  const [status, setStatus] = useState('Unregistered')
  const [dismissed, dismiss] = useState(() => { try { return !!localStorage.getItem('journal.push.later') } catch { return false } })
  const [notice, setNotice] = useState(null)
  const sync = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const controller = new AbortController()
    let inFlight = false, unsubscribe, lastSync = 0
    const seen = new Set()
    async function check(force = false) {
      if (inFlight || controller.signal.aborted) return
      inFlight = true
      try {
        if (!await supported()) {
          if (!controller.signal.aborted) setPermission('Unsupported')
          return
        }
        if (controller.signal.aborted) return
        const current = Notification.permission
        setPermission(current)
        if (current !== 'granted') {
          lastSync = 0
          unsubscribe?.()
          unsubscribe = null
          setStatus('Unregistered')
          return
        }
        if (!force && Date.now() - lastSync < 30000) return
        setStatus('Registering')
        await registerPush(owner, controller.signal)
        if (!unsubscribe && !controller.signal.aborted) {
          unsubscribe = await listen(owner, payload => {
            if (controller.signal.aborted || seen.has(payload.messageId)) return
            if (payload.messageId) seen.add(payload.messageId)
            const data = payload.data || {}
            setNotice({ title: payload.notification?.title || data.title || 'Daily Journal',
              body: payload.notification?.body || data.body, path: data.type === 'AMBITION' && ambitionPath(data.ambition_id) })
          })
        }
        if (controller.signal.aborted) { unsubscribe?.(); return }
        lastSync = Date.now()
        setStatus('Registered')
      } catch {
        if (!controller.signal.aborted) setStatus('Registration failed')
      } finally { inFlight = false }
    }
    sync.current = check
    const onReturn = () => { if (!document.hidden) check() }
    check()
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      controller.abort()
      unsubscribe?.()
      sync.current = null
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [owner])

  async function enable() {
    try {
      if (Notification.permission === 'default') {
        const result = await Notification.requestPermission()
        setPermission(result)
        if (result === 'default') later()
      }
      await sync.current?.(true)
    } catch { setStatus('Registration failed') }
  }
  function later() {
    dismiss(true)
    try { localStorage.setItem('journal.push.later', '1') } catch { /* Session dismissal remains active. */ }
  }
  return <Context.Provider value={{ permission, status, enable, dismissed, later }}>{children}
    <aside className="push-stack" aria-live="polite"><AnimatePresence>
      {notice && <motion.section key="message" className="push-card" initial={{ opacity: 0, y: reduced ? 0 : -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
        <Bell/><button className="push-close icon-button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X/></button>
        <h2>{notice.title}</h2><p>{notice.body}</p>{notice.path && <Link to={notice.path} onClick={() => setNotice(null)}>View ambition</Link>}
      </motion.section>}
    </AnimatePresence></aside>
  </Context.Provider>
}
export function NotificationSettings() {
  const { permission, status, enable } = useContext(Context)
  return <section className="settings-card"><div className="settings-title"><Bell/><div><h2>Notifications</h2><p>{deviceName()}</p></div></div>
    <p aria-live="polite">Browser permission · {permission}<br/>Device registration · {status}</p>
    {permission === 'denied' && <p>Open this site’s permissions in your browser, allow notifications, then return here.</p>}
    {(permission === 'default' || status === 'Registration failed') && permission !== 'denied' && <button className="button button-secondary" onClick={enable}>{status === 'Registration failed' ? 'Retry registration' : 'Enable notifications'}</button>}
  </section>
}

export function NotificationInvite() {
  const { permission, dismissed, enable, later } = useContext(Context)
  return <>
      {permission === 'default' && !dismissed && <motion.section key="invite" className="push-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <Bell/><h2>Stay connected to your dreams.</h2><p>Receive updates about the ambitions you’re working toward.</p>
        <button className="button button-primary" onClick={enable}>Enable notifications</button><button className="button button-ghost" onClick={later}>Maybe later</button>
      </motion.section>}
  </>
}
