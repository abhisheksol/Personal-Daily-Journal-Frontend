import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Check, Clock3, RefreshCw, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { productivityApi } from '../../api/productivityApi'
import './productivity.css'

function validateScore(row) {
  const score = row?.todays_productivity
  if (!score || typeof score !== 'object') return null
  const keys = [
    'scheduled_tasks',
    'completed_tasks',
    'scheduled_tasks_completed',
    'extra_tasks_completed',
    'pending_tasks',
  ]
  if (!keys.every((key) => Number.isFinite(Number(score[key])) && Number(score[key]) >= 0)) {
    return null
  }
  if (score.productivity_percentage != null && !Number.isFinite(Number(score.productivity_percentage))) {
    return null
  }
  return Object.fromEntries(
    Object.entries(score).map(([key, value]) => [key, value == null ? null : Number(value)]),
  )
}

export default function ProductivityToday({ userId, day, revision = 0 }) {
  const [state, setState] = useState({ status: 'loading', score: null })
  const [retry, setRetry] = useState(0)
  const reload = useCallback(() => setRetry((value) => value + 1), [])

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    queueMicrotask(() => {
      if (!controller.signal.aborted) setState({ status: 'loading', score: null })
    })
    productivityApi.today({ signal: controller.signal })
      .then((rows) => {
        if (controller.signal.aborted) return
        const row = rows.find((item) => String(item.id) === String(userId))
        const score = validateScore(row)
        setState(score
          ? { status: 'ready', score }
          : { status: 'error', score: null })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error', score: null })
      })
    return () => controller.abort()
  }, [userId, day, revision, retry])

  const { status, score } = state
  const scheduled = score?.scheduled_tasks ?? 0
  const scheduledDone = score?.scheduled_tasks_completed ?? 0
  const completed = score?.completed_tasks ?? 0
  const extra = score?.extra_tasks_completed ?? 0
  const pending = score?.pending_tasks ?? 0
  const rate = score?.productivity_percentage
  const percent = rate == null ? 0 : Math.max(0, Math.min(100, rate))
  const noPlan = scheduled === 0
  const heading = noPlan
    ? 'A day with room to grow.'
    : percent === 100
      ? 'You kept every promise to yourself.'
      : scheduledDone > 0
        ? 'A little progress adds up.'
        : 'Every step starts somewhere.'

  return (
    <section className="productivity-card" aria-labelledby="productivity-title">
      <div className="productivity-card-top">
        <span className="productivity-eyebrow"><span className="productivity-pulse" /> DAILY RHYTHM · TODAY</span>
        <button
          className="productivity-refresh"
          type="button"
          onClick={reload}
          disabled={status === 'loading'}
          aria-label="Refresh today's productivity"
          title="Refresh productivity"
        >
          <RefreshCw size={17} className={status === 'loading' ? 'spin' : ''} />
        </button>
      </div>

      {status === 'loading' && (
        <div className="productivity-placeholder" role="status" aria-live="polite">
          <div className="productivity-ring productivity-ring-empty"><span>···</span></div>
          <div>
            <h2 id="productivity-title">Today's momentum</h2>
            <p>Gathering your progress…</p>
            <div className="productivity-skeleton" />
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="productivity-unavailable" role="alert">
          <h2 id="productivity-title">Today's momentum</h2>
          <p>We couldn't load your productivity right now. Your tasks are still available.</p>
          <button type="button" onClick={reload}>Try again <RefreshCw size={15} /></button>
        </div>
      )}

      {status === 'ready' && (
        <>
          <div className="productivity-main">
            <div
              className={'productivity-ring' + (noPlan ? ' productivity-ring-empty' : '')}
              style={{ '--progress': percent + '%' }}
              role="img"
              aria-label={noPlan
                ? 'No tasks scheduled for today'
                : percent + '% of today\'s scheduled tasks completed today'}
            >
              <div className="productivity-ring-inner">
                <strong>{noPlan ? '—' : percent + '%'}</strong>
                <span>{noPlan ? 'Unscheduled' : 'OF YOUR PLAN'}</span>
              </div>
            </div>
            <div className="productivity-story">
              <h2 id="productivity-title">Today's momentum</h2>
              <p className="productivity-statement">{heading}</p>
              <p className="productivity-description">
                {noPlan
                  ? 'No tasks were scheduled for today. Your extra progress still counts.'
                  : scheduledDone + ' of ' + scheduled + ' scheduled ' +
                    (scheduled === 1 ? 'task' : 'tasks') + ' completed today.'}
              </p>
              <div
                className="productivity-progress"
                role="progressbar"
                aria-label="Scheduled tasks completed today"
                aria-valuemin={0}
                aria-valuemax={scheduled}
                aria-valuenow={scheduledDone}
                aria-valuetext={scheduledDone + ' of ' + scheduled + ' tasks'}
              >
                <span style={{ width: percent + '%' }} />
              </div>
              <div className="productivity-progress-labels">
                <span>Planned progress</span>
                <strong>{scheduledDone}/{scheduled}</strong>
              </div>
            </div>
          </div>

          <div className="productivity-stats" aria-label="Today's task summary">
            <div className="productivity-stat">
              <span className="productivity-stat-icon"><Check size={18} /></span>
              <strong>{completed}</strong>
              <small>Completed today</small>
            </div>
            <div className="productivity-stat">
              <span className="productivity-stat-icon"><Clock3 size={18} /></span>
              <strong>{pending}</strong>
              <small>Still on your plan</small>
            </div>
            <div className="productivity-stat">
              <span className="productivity-stat-icon"><Sparkles size={18} /></span>
              <strong>+{extra}</strong>
              <small>Beyond the plan</small>
            </div>
          </div>
          <div className="productivity-footer">
            <span>Extra tasks are celebrated, not used to hide missed commitments.</span>
            <Link to="/app/journey/tasks">View tasks <ArrowUpRight size={16} /></Link>
          </div>
        </>
      )}
    </section>
  )
}
