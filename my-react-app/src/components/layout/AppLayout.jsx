import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookHeart,
  CalendarDays,
  ChartNoAxesCombined,
  House,
  LogOut,
  Menu,
  Moon,
  PenLine,
  Settings,
  Sun,
  Compass,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Dialog from '../ui/Dialog'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useJournal } from '../../context/JournalContext'
import { ErrorState } from '../ui/States'
const nav = [
  { to: '/app', label: 'Home', icon: House, end: true },
  { to: '/app/journey', label: 'My Journey', icon: Compass },
  { to: '/app/today', label: 'Journal', icon: PenLine },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/insights', label: 'Insights', icon: ChartNoAxesCombined },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]
function Brand({ close }) {
  return (
    <NavLink onClick={close} to="/app" className="brand">
      <span className="brand-mark">
        <BookHeart />
      </span>
      <span>
        <strong>{import.meta.env.VITE_APP_NAME || 'Daily Journal'}</strong>
      </span>
    </NavLink>
  )
}
function NavigationItems({ items, close, compact }) {
  const { pathname } = useLocation()
  return items.map(({ to, label, icon: Icon, end }) => {
    const journal =
      to === '/app/today' &&
      (pathname === '/app/history' || pathname.startsWith('/app/entries/'))
    return (
      <NavLink
        key={to}
        end={end}
        to={to}
        onClick={close}
        className={({ isActive }) =>
          isActive || journal ? 'active' : undefined
        }
      >
        <Icon />
        <span>{compact && label==='My Journey' ? 'Journey' : label}</span>
      </NavLink>
    )
  })
}
function SidebarContent({ close }) {
  const { user, logout } = useAuth()
  return (
    <>
      <Brand close={close} />
      <nav className="side-nav" aria-label="Primary navigation">
        <NavigationItems items={nav} close={close} />
      </nav>
      <div className="side-profile">
        <div className="avatar">
          {(user?.firstName || user?.username || 'J')[0].toUpperCase()}
        </div>
        <div>
          <strong>{user?.firstName || user?.username}</strong>
          <small>Private journal</small>
        </div>
        <button onClick={logout} className="icon-button" aria-label="Log out">
          <LogOut />
        </button>
      </div>
    </>
  )
}
export default function AppLayout() {
  const [menu, setMenu] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const { error, loading, refresh } = useJournal()
  const location = useLocation()
  const reducedMotion = useReducedMotion()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <SidebarContent />
      </aside>
      <header className="mobile-header">
        <Brand />
        <div>
          <button
            className="icon-button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <button
            className="icon-button"
            onClick={() => setMenu(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
        </div>
      </header>
      {menu && (
        <Dialog title="Navigation" onClose={() => setMenu(false)}>
          <div className="menu-content">
            <SidebarContent close={() => setMenu(false)} />
          </div>
        </Dialog>
      )}
      <main className="main-content">
        <div className="desktop-utility">
          <span>
            {'Workspace / ' + (nav.slice(1).find(item=>location.pathname.startsWith(item.to))?.label || (location.pathname==='/app'?'Home':'Journal'))}
          </span>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? (
              <>
                <Sun /> Light
              </>
            ) : (
              <>
                <Moon /> Night
              </>
            )}
          </button>
        </div>
        {loading && (
          <p className="data-loading" role="status">
            Gathering your reflections…
          </p>
        )}
        {error && (
          <ErrorState
            message="Your reflections could not be loaded. Check your connection and try again."
            retry={refresh}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            className="route-transition"
            initial={reducedMotion ? false : { opacity: 0, y: 12, filter: 'blur(3px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -7, filter: 'blur(2px)' }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.23, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavigationItems compact items={nav.slice(0, 4)} />
      </nav>
    </div>
  )
}
