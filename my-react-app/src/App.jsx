import { lazy, Suspense } from 'react'
import { NotificationProvider } from './components/notifications/Notifications'
import { useLocation, useParams, Navigate, Route, Routes } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { useAuth } from './context/AuthContext'
import { PageLoader } from './components/ui/States'
import AppLayout from './components/layout/AppLayout'
import RouteErrorBoundary from './components/ui/RouteErrorBoundary'

const Landing = lazy(() => import('./pages/Landing'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const TodayJournal = lazy(() => import('./pages/TodayJournal'))
const History = lazy(() => import('./pages/History'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const EditJournal = lazy(() => import('./pages/EditJournal'))
const EntryDetail = lazy(() => import('./pages/EntryDetail'))
const Insights = lazy(() => import('./pages/Insights'))
const Settings = lazy(() => import('./pages/Settings'))
const Journey = lazy(() => import('./pages/Journey'))

function LegacyJourney({ section }) {
  const { id } = useParams()
  return <Navigate replace to={['/app/journey', section, id].filter(Boolean).join('/')} />
}

function Protected({ children }) {
  const { loading, isAuthenticated } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader />
  return isAuthenticated ? children : <Navigate to="/login" state={{ from: location.pathname + location.search + location.hash }} replace />
}

const guarded = (page) => <RouteErrorBoundary>{page}</RouteErrorBoundary>

export default function App() {
  return <RouteErrorBoundary><Suspense fallback={<PageLoader />}><AnimatePresence mode="wait"><Routes>
    <Route path="/" element={guarded(<Landing />)} />
    <Route path="/login" element={guarded(<AuthPage mode="login" />)} />
    <Route path="/register" element={guarded(<AuthPage mode="register" />)} />
    <Route path="/app" element={guarded(<Protected><NotificationProvider><AppLayout /></NotificationProvider></Protected>)}>
      <Route index element={guarded(<Dashboard />)} />
      <Route path="journey" element={guarded(<Journey />)} />
      <Route path="growth" element={<LegacyJourney />} />
      <Route path="ambitions" element={<LegacyJourney section="ambitions" />} />
      <Route path="journey/ambitions" element={guarded(<Journey key="ambitions" section="ambitions" />)} />
      <Route path="ambitions/:id" element={<LegacyJourney section="ambitions" />} />
      <Route path="journey/ambitions/:id" element={guarded(<Journey key="ambitions/:id" section="ambitions" />)} />
      <Route path="goals" element={<LegacyJourney section="goals" />} />
      <Route path="journey/goals" element={guarded(<Journey key="goals" section="goals" />)} />
      <Route path="goals/:id" element={<LegacyJourney section="goals" />} />
      <Route path="journey/goals/:id" element={guarded(<Journey key="goals/:id" section="goals" />)} />
      <Route path="tasks" element={<LegacyJourney section="tasks" />} />
      <Route path="journey/tasks" element={guarded(<Journey key="tasks" section="tasks" />)} />
      <Route path="today" element={guarded(<TodayJournal />)} />
      <Route path="history" element={guarded(<History />)} />
      <Route path="calendar" element={guarded(<CalendarPage />)} />
      <Route path="entries/date/:date" element={guarded(<EntryDetail />)} />
      <Route path="entries/:id/edit" element={guarded(<EditJournal />)} />
      <Route path="entries/:id" element={guarded(<EntryDetail />)} />
      <Route path="insights" element={guarded(<Insights />)} />
      <Route path="settings" element={guarded(<Settings />)} />
    </Route>
    <Route path="*" element={guarded(<div className="page not-found"><span className="eyebrow">Page not found</span><h1>This page has wandered off.</h1><p>The address may have changed. Your journal is safe.</p><a className="button button-primary" href="/">Return home</a></div>)} />
  </Routes></AnimatePresence></Suspense></RouteErrorBoundary>
}
