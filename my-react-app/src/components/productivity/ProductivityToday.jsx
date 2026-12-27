import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { productivityApi } from '../../api/productivityApi'
import './productivity.css'

const countKeys = ['scheduled_tasks', 'completed_tasks', 'scheduled_tasks_completed', 'extra_tasks_completed', 'pending_tasks']

function readScore(row) {
  if (!row || typeof row.todays_productivity !== 'object' || row.todays_productivity === null) return null
  const source = row.todays_productivity
  if (!countKeys.every((key) => Number.isInteger(Number(source[key])) && Number(source[key]) >= 0 && source[key] != null)) return null
  if (source.productivity_percentage != null && !Number.isFinite(Number(source.productivity_percentage))) return null
  return {
    ...Object.fromEntries(countKeys.map((key) => [key, Number(source[key])])),
    productivity_percentage: source.productivity_percentage == null ? null : Number(source.productivity_percentage),
  }
}

function useProductivity(userId, day, revision) {
  const [state, setState] = useState({ status: 'loading', score: null })
  const [retry, setRetry] = useState(0)
  const refresh = useCallback(() => setRetry((value) => value + 1), [])
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    queueMicrotask(() => {
      if (!controller.signal.aborted) setState({ status: 'loading', score: null })
    })
    productivityApi.today({ signal: controller.signal })
      .then((rows) => {
        if (controller.signal.aborted) return
        const score = readScore(rows.find((row) => String(row.id) === String(userId)))
        setState(score ? { status: 'ready', score } : { status: 'error', score: null })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error', score: null })
      })
    return () => controller.abort()
  }, [userId, day, revision, retry])
  return { ...state, refresh }
}

function SectionHeading({ compact, loading, refresh }) {
  return (
    <div className="pd-heading">
      <div>
        <span className="pd-overline">FOCUS / {compact ? 'TODAY' : 'DAILY OVERVIEW'}</span>
        <h2>{compact ? 'Today, in progress' : 'Your productivity'}</h2>
      </div>
      <button className="pd-refresh" type="button" onClick={refresh} disabled={loading} title="Refresh productivity" aria-label="Refresh productivity">
        <RefreshCw size={17} className={loading ? 'spin' : ''} />
      </button>
    </div>
  )
}

export default function ProductivityToday({ userId, day, revision = 0, variant = 'compact' }) {
  const { status, score, refresh } = useProductivity(userId, day, revision)
  const compact = variant !== 'detailed'
  const scheduled = score?.scheduled_tasks ?? 0
  const completed = score?.completed_tasks ?? 0
  const fulfilled = score?.scheduled_tasks_completed ?? 0
  const extra = score?.extra_tasks_completed ?? 0
  const pending = score?.pending_tasks ?? 0
  const percent = score?.productivity_percentage == null ? null : Math.max(0, Math.min(100, score.productivity_percentage))
  const hasPlan = scheduled > 0
  const loading = status === 'loading'

  return (
    <section className={'pd-panel ' + (compact ? 'pd-compact' : 'pd-detailed')} aria-label="Daily productivity">
      <SectionHeading compact={compact} loading={loading} refresh={refresh} />

      {loading && (
        <div role="status" aria-live="polite" className="pd-state">
          <div className="pd-loading-line" />
          <p>Loading today's progress…</p>
        </div>
      )}
      {status === 'error' && (
        <div className="pd-state" role="alert">
          <p>Your productivity is unavailable right now. Please check the connection.</p>
          <button type="button" onClick={refresh}>Try again <ArrowUpRight size={15} /></button>
        </div>
      )}
      {status === 'ready' && (
        <>
          <div className="pd-feature">
            <div className="pd-feature-copy">
              <span className="pd-metric-label">{compact ? 'Plan completed today' : 'Today’s plan completion'}</span>
              <div className="pd-headline">
                <strong className="pd-score">{hasPlan && percent != null ? percent + '%' : '—'}</strong>
                <span className="pd-score-subtitle">
                  {hasPlan ? fulfilled + ' of ' + scheduled + ' planned tasks' : 'No tasks planned for today'}
                </span>
              </div>
            </div>
            <div className="pd-feature-aside">
              <span className="pd-feature-note">{hasPlan ? 'Completed against today’s original schedule' : 'An open day'}</span>
              <span className="pd-feature-fraction">{fulfilled}<span> / {scheduled}</span></span>
            </div>
          </div>

          <div className="pd-track" role={hasPlan ? 'progressbar' : undefined} aria-label={hasPlan ? 'Today’s planned task completion' : undefined} aria-valuemin={hasPlan ? 0 : undefined} aria-valuemax={hasPlan ? 100 : undefined} aria-valuenow={hasPlan && percent != null ? percent : undefined}>
            <span style={{ width: (percent ?? 0) + '%' }} />
          </div>

          {compact ? (
            <div className="pd-compact-bottom">
              <span><strong>{completed}</strong> finished today <i>·</i> <strong>{pending}</strong> pending <i>·</i> <strong>{extra}</strong> extra</span>
              <Link to="/app/insights">Explore insights <ArrowUpRight size={15} /></Link>
            </div>
          ) : (
            <>
              <div className="pd-breakdown">
                <div className="pd-breakdown-item">
                  <span className="pd-breakdown-index">01</span>
                  <strong>{scheduled}</strong>
                  <span>Planned</span>
                  <small>Original deadlines today</small>
                </div>
                <div className="pd-breakdown-item">
                  <span className="pd-breakdown-index">02</span>
                  <strong>{fulfilled}</strong>
                  <span>Plan completed</span>
                  <small>Scheduled and finished today</small>
                </div>
                <div className="pd-breakdown-item">
                  <span className="pd-breakdown-index">03</span>
                  <strong>{extra}</strong>
                  <span>Extra progress</span>
                  <small>Finished outside today’s plan</small>
                </div>
                <div className="pd-breakdown-item">
                  <span className="pd-breakdown-index">04</span>
                  <strong>{pending}</strong>
                  <span>Still pending</span>
                  <small>Scheduled tasks not yet finished</small>
                </div>
              </div>
              <div className="pd-detailed-footer">
                <p><strong>{completed} tasks completed today.</strong> Your completion rate counts only tasks originally scheduled for today; extra work is shown separately.</p>
                <Link to="/app/journey/tasks">Open your tasks <ArrowUpRight size={16} /></Link>
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}
